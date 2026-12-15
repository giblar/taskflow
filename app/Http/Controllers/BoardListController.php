<?php

namespace App\Http\Controllers;

use App\Events\BoardUpdated;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Workspace;
use App\Services\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BoardListController extends Controller
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function store(Request $request, Workspace $workspace, Board $board): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('manageLists', $board);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'color' => ['nullable', 'string', 'max:20'],
            'is_done_list' => ['boolean'],
        ]);

        $maxPosition = $board->lists()->max('position');
        $list = BoardList::create([
            'board_id' => $board->id,
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name'], '_'),
            'color' => $validated['color'] ?? '#111111',
            'position' => is_null($maxPosition) ? 0 : $maxPosition + 1,
            'is_done_list' => $validated['is_done_list'] ?? false,
        ]);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'list.created',
            "{$request->user()->name} added list \"{$list->name}\"",
            $board,
        );

        broadcast(new BoardUpdated($board->id, 'list.created', ['list_id' => $list->id]))->toOthers();

        return back()->with('success', "List \"{$list->name}\" added.");
    }

    public function update(Request $request, Workspace $workspace, Board $board, BoardList $list): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $list->board_id === (int) $board->id, 404);
        $this->authorize('update', $list);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'color' => ['nullable', 'string', 'max:20'],
            'is_done_list' => ['sometimes', 'boolean'],
        ]);

        $list->update([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name'], '_'),
            'color' => $validated['color'] ?? $list->color,
            'is_done_list' => $validated['is_done_list'] ?? $list->is_done_list,
        ]);

        broadcast(new BoardUpdated($board->id, 'list.updated', ['list_id' => $list->id]))->toOthers();

        return back()->with('success', 'List updated.');
    }

    public function reorder(Request $request, Workspace $workspace, Board $board): JsonResponse|RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('manageLists', $board);

        $validated = $request->validate([
            'list_ids' => ['required', 'array', 'min:1'],
            'list_ids.*' => ['integer', 'exists:lists,id'],
        ]);

        DB::transaction(function () use ($board, $validated) {
            foreach ($validated['list_ids'] as $position => $listId) {
                BoardList::where('id', $listId)
                    ->where('board_id', $board->id)
                    ->update(['position' => $position]);
            }
        });

        broadcast(new BoardUpdated($board->id, 'list.reordered'))->toOthers();

        if ($request->expectsJson()) {
            return response()->json(['status' => 'ok']);
        }

        return back();
    }

    public function destroy(Request $request, Workspace $workspace, Board $board, BoardList $list): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $list->board_id === (int) $board->id, 404);
        $this->authorize('delete', $list);

        $name = $list->name;
        $list->update(['is_archived' => true]);
        $list->delete();

        broadcast(new BoardUpdated($board->id, 'list.deleted', ['list_id' => $list->id]))->toOthers();

        return back()->with('success', "List \"{$name}\" archived.");
    }
}
