<?php

namespace App\Http\Controllers;

use App\Models\Board;
use App\Models\Card;
use App\Models\Checklist;
use App\Models\ChecklistItem;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChecklistController extends Controller
{
    public function store(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
        ]);

        $maxPos = $card->checklists()->max('position');
        $checklist = Checklist::create([
            'card_id' => $card->id,
            'title' => $validated['title'],
            'position' => is_null($maxPos) ? 0 : $maxPos + 1,
        ]);

        return response()->json(['checklist' => $checklist->load('items')], 201);
    }

    public function destroy(Workspace $workspace, Board $board, Card $card, Checklist $checklist): JsonResponse
    {
        abort_unless((int) $checklist->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $checklist->delete();

        return response()->json(['status' => 'ok']);
    }

    public function storeItem(Request $request, Workspace $workspace, Board $board, Card $card, Checklist $checklist): JsonResponse
    {
        abort_unless((int) $checklist->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
        ]);

        $maxPos = $checklist->items()->max('position');
        $item = ChecklistItem::create([
            'checklist_id' => $checklist->id,
            'title' => $validated['title'],
            'position' => is_null($maxPos) ? 0 : $maxPos + 1,
        ]);

        return response()->json(['item' => $item], 201);
    }

    public function toggleItem(Workspace $workspace, Board $board, Card $card, ChecklistItem $item): JsonResponse
    {
        abort_unless((int) $item->checklist->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $completed = ! $item->is_completed;
        $item->update([
            'is_completed' => $completed,
            'completed_at' => $completed ? now() : null,
        ]);

        return response()->json(['item' => $item]);
    }

    public function destroyItem(Workspace $workspace, Board $board, Card $card, ChecklistItem $item): JsonResponse
    {
        abort_unless((int) $item->checklist->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $item->delete();

        return response()->json(['status' => 'ok']);
    }
}
