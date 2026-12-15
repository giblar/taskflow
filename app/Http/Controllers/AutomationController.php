<?php

namespace App\Http\Controllers;

use App\Models\Automation;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AutomationController extends Controller
{
    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $automations = $workspace->automations()
            ->with(['board:id,name', 'creator:id,name'])
            ->latest()
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'name' => $a->name,
                'board_id' => $a->board_id,
                'board_name' => $a->board?->name ?? 'All Boards',
                'trigger_type' => $a->trigger_type,
                'trigger_config' => $a->trigger_config ?? [],
                'action_type' => $a->action_type,
                'action_config' => $a->action_config ?? [],
                'is_active' => $a->is_active,
                'runs_count' => $a->runs_count,
                'last_run_at' => $a->last_run_at?->toIso8601String(),
                'creator_name' => $a->creator?->name,
            ]);

        $boards = $workspace->boards()->where('is_archived', false)->get(['id', 'name']);

        return Inertia::render('Automations/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
                'can_manage' => $workspace->userIsAdmin($request->user()),
            ],
            'automations' => $automations,
            'boards' => $boards,
        ]);
    }

    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $this->authorize('manageAutomations', $workspace);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'board_id' => ['nullable', 'integer', Rule::exists('boards', 'id')->where('workspace_id', $workspace->id)],
            'trigger_type' => ['required', Rule::in([
                Automation::TRIGGER_CARD_MOVED_TO_LIST,
                Automation::TRIGGER_CARD_ASSIGNED,
                Automation::TRIGGER_CARD_OVERDUE,
                Automation::TRIGGER_CARD_CREATED,
            ])],
            'trigger_config' => ['nullable', 'array'],
            'action_type' => ['required', Rule::in([
                Automation::ACTION_MARK_COMPLETED,
                Automation::ACTION_MARK_OVERDUE,
                Automation::ACTION_NOTIFY_ASSIGNEE,
                Automation::ACTION_NOTIFY_REVIEWERS,
                Automation::ACTION_SET_PRIORITY,
            ])],
            'action_config' => ['nullable', 'array'],
        ]);

        Automation::create([
            'workspace_id' => $workspace->id,
            'board_id' => $validated['board_id'] ?? null,
            'created_by' => $request->user()->id,
            'name' => $validated['name'],
            'trigger_type' => $validated['trigger_type'],
            'trigger_config' => $validated['trigger_config'] ?? [],
            'action_type' => $validated['action_type'],
            'action_config' => $validated['action_config'] ?? [],
            'is_active' => true,
        ]);

        return back()->with('success', "Automation \"{$validated['name']}\" created.");
    }

    public function toggle(Request $request, Workspace $workspace, Automation $automation): RedirectResponse
    {
        abort_unless((int) $automation->workspace_id === (int) $workspace->id, 404);
        $this->authorize('update', $automation);

        $automation->update(['is_active' => ! $automation->is_active]);

        return back()->with('success', $automation->is_active ? 'Automation enabled.' : 'Automation paused.');
    }

    public function destroy(Workspace $workspace, Automation $automation): RedirectResponse
    {
        abort_unless((int) $automation->workspace_id === (int) $workspace->id, 404);
        $this->authorize('delete', $automation);

        $automation->delete();

        return back()->with('success', 'Automation deleted.');
    }
}
