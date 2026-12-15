<?php

namespace App\Console\Commands;

use App\Models\Automation;
use App\Models\Card;
use App\Services\AutomationService;
use Illuminate\Console\Command;

class ProcessOverdueCardsCommand extends Command
{
    protected $signature = 'taskflow:process-overdue';
    protected $description = 'Mark past-due incomplete cards as overdue and trigger overdue automations.';

    public function handle(AutomationService $automationService): int
    {
        $cards = Card::query()
            ->where('status', '!=', 'done')
            ->where('is_archived', false)
            ->where('is_overdue', false)
            ->whereNotNull('due_date')
            ->where('due_date', '<', now())
            ->get();

        foreach ($cards as $card) {
            $card->forceFill(['is_overdue' => true])->save();
            $automationService->handleTrigger(Automation::TRIGGER_CARD_OVERDUE, $card);
        }

        $this->info("Processed {$cards->count()} overdue cards.");

        return self::SUCCESS;
    }
}
