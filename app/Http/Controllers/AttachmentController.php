<?php

namespace App\Http\Controllers;

use App\Models\Attachment;
use App\Models\Board;
use App\Models\Card;
use App\Models\Workspace;
use App\Services\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function store(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $request->validate([
            'file' => [
                'required',
                'file',
                'max:10240', // 10MB
                'mimes:pdf,png,jpg,jpeg,gif,webp,txt,md,csv,doc,docx,xls,xlsx,zip',
            ],
        ]);

        $file = $request->file('file');
        $storedPath = $file->store("attachments/workspace_{$workspace->id}/card_{$card->id}", 'local');

        $attachment = Attachment::create([
            'card_id' => $card->id,
            'user_id' => $request->user()->id,
            'original_name' => $file->getClientOriginalName(),
            'file_path' => $storedPath,
            'mime_type' => $file->getClientMimeType() ?: 'application/octet-stream',
            'file_size' => $file->getSize(),
        ]);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'attachment.uploaded',
            "{$request->user()->name} attached \"{$attachment->original_name}\" to \"{$card->title}\"",
            $board,
            $card,
        );

        return response()->json([
            'attachment' => [
                'id' => $attachment->id,
                'original_name' => $attachment->original_name,
                'mime_type' => $attachment->mime_type,
                'file_size' => $attachment->file_size,
                'created_at' => $attachment->created_at->toIso8601String(),
                'user' => $request->user()->only(['id', 'name']),
                'download_url' => route('attachments.download', [$workspace->id, $board->id, $card->id, $attachment->id]),
            ],
        ], 201);
    }

    public function download(Workspace $workspace, Board $board, Card $card, Attachment $attachment): StreamedResponse
    {
        abort_unless(
            (int) $board->workspace_id === (int) $workspace->id
            && (int) $card->board_id === (int) $board->id
            && (int) $attachment->card_id === (int) $card->id,
            404
        );
        $this->authorize('view', $card);

        abort_unless(Storage::disk('local')->exists($attachment->file_path), 404);

        return Storage::disk('local')->download($attachment->file_path, $attachment->original_name);
    }

    public function destroy(Workspace $workspace, Board $board, Card $card, Attachment $attachment): JsonResponse
    {
        abort_unless(
            (int) $board->workspace_id === (int) $workspace->id
            && (int) $card->board_id === (int) $board->id
            && (int) $attachment->card_id === (int) $card->id,
            404
        );
        $this->authorize('update', $card);

        Storage::disk('local')->delete($attachment->file_path);
        $attachment->delete();

        return response()->json(['status' => 'ok']);
    }
}
