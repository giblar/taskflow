<?php

namespace App\Services;

use App\Models\Automation;
use App\Models\Card;
use App\Models\User;
use App\Notifications\TaskflowNotification;

class AutomationService
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function handleTrigger(string $triggerType, Card $card, array $context = []): int
    {
        $board = $card->board()->with('workspace')->first();
        if (! $board) {
            return 0;
        }

        $automations = Automation::query()
            ->where('workspace_id', $board->workspace_id)
            ->where('is_active', true)
            ->where('trigger_type', $triggerType)
            ->where(function ($q) use ($board) {
                $q->whereNull('board_id')
                    ->orWhere('board_id', $board->id);
            })
            ->get();

        $executed = 0;

        foreach ($automations as $automation) {
            if (! $this->matchesTriggerConfig($automation, $card, $context)) {
                continue;
            }

            $this->executeAction($automation, $card, $context);
            $automation->increment('runs_count');
            $automation->forceFill(['last_run_at' => now()])->save();
            $executed++;
        }

        return $executed;
    }

    protected function matchesTriggerConfig(Automation $automation, Card $card, array $context): bool
    {
        $config = $automation->trigger_config ?? [];

        if ($automation->trigger_type === Automation::TRIGGER_CARD_MOVED_TO_LIST) {
            $targetListName = $config['list_name'] ?? null;
            $targetStatus = $config['status'] ?? null;

            if ($targetListName && isset($context['list_name'])) {
                if (strtolower($targetListName) !== strtolower($context['list_name'])) {
                    return false;
                }
            }

            if ($targetStatus && $card->status !== $targetStatus) {
                return false;
            }
        }

        return true;
    }

    protected function executeAction(Automation $automation, Card $card, array $context): void
    {
        $config = $automation->action_config ?? [];
        $board = $card->board;
        $actionUrl = route('boards.show', [$board->workspace_id, $board->id]).'?card='.$card->id;

        match ($automation->action_type) {
            Automation::ACTION_MARK_COMPLETED => $card->forceFill([
                'status' => 'done',
                'completed_at' => $card->completed_at ?? now(),
                'is_overdue' => false,
            ])->save(),

            Automation::ACTION_MARK_OVERDUE => $card->forceFill([
                'is_overdue' => true,
            ])->save(),

            Automation::ACTION_SET_PRIORITY => $card->forceFill([
                'priority' => in_array($config['priority'] ?? '', Card::PRIORITIES, true)
                    ? $config['priority']
                    : 'high',
            ])->save(),

            Automation::ACTION_NOTIFY_ASSIGNEE => $this->notifyAssignees($card, $automation, $actionUrl),

            Automation::ACTION_NOTIFY_REVIEWERS => $this->notifyReviewers($card, $automation, $actionUrl),

            default => null,
        };

        $this->activityService->log(
            $board->workspace_id,
            $context['actor'] ?? null,
            'automation.executed',
            "Automation \"{$automation->name}\" ran on \"{$card->title}\"",
            $board->id,
            $card->id,
            ['automation_id' => $automation->id, 'action_type' => $automation->action_type],
        );
    }

    protected function notifyAssignees(Card $card, Automation $automation, string $actionUrl): void
    {
        $recipients = $card->assignees()->get();
        foreach ($recipients as $user) {
            $user->notify(new TaskflowNotification(
                title: 'Automation: Task Assigned',
                message: "\"{$card->title}\" triggered rule \"{$automation->name}\".",
                category: 'automation',
                actionUrl: $actionUrl,
                meta: ['card_id' => $card->id, 'automation_id' => $automation->id],
            ));
        }
    }

    protected function notifyReviewers(Card $card, Automation $automation, string $actionUrl): void
    {
        $workspace = $card->board->workspace;
        $admins = $workspace->members()
            ->wherePivotIn('role', ['owner', 'admin'])
            ->get();

        foreach ($admins as $reviewer) {
            $reviewer->notify(new TaskflowNotification(
                title: 'Ready for Review',
                message: "\"{$card->title}\" is ready for review ({$automation->name}).",
                category: 'review',
                actionUrl: $actionUrl,
                meta: ['card_id' => $card->id, 'automation_id' => $automation->id],
            ));
        }
    }
}
