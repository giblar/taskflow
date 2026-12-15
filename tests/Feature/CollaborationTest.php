<?php

namespace Tests\Feature;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CollaborationTest extends TestCase
{
    use RefreshDatabase;

    public function test_comment_with_mention_notifies_mentioned_member(): void
    {
        $owner = User::factory()->create(['name' => 'Alex Rivera']);
        $maya = User::factory()->create(['name' => 'Maya Lin', 'email' => 'maya@taskflow.app']);

        $workspace = Workspace::create(['name' => 'Studio', 'slug' => 'studio-1', 'owner_id' => $owner->id]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);
        $workspace->members()->attach($maya->id, ['role' => Workspace::ROLE_MEMBER]);

        $board = Board::create(['workspace_id' => $workspace->id, 'created_by' => $owner->id, 'name' => 'Design']);
        $list = BoardList::create(['board_id' => $board->id, 'name' => 'To Do', 'slug' => 'todo', 'position' => 0]);
        $card = Card::create(['board_id' => $board->id, 'list_id' => $list->id, 'created_by' => $owner->id, 'title' => 'Hero Banner']);

        $this->actingAs($owner)
            ->postJson(route('comments.store', [$workspace->id, $board->id, $card->id]), [
                'body' => 'Hey @Maya please check the border radius!',
            ])
            ->assertCreated();

        $this->assertCount(1, $maya->fresh()->notifications);
        $this->assertEquals('You were mentioned', $maya->notifications->first()->data['title']);

        // Mark notification read
        $notifId = $maya->notifications->first()->id;
        $this->actingAs($maya)
            ->postJson(route('notifications.read', $notifId))
            ->assertOk();

        $this->assertEquals(0, $maya->fresh()->unreadNotifications()->count());
    }

    public function test_attachment_upload_and_protected_download(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $outsider = User::factory()->create();

        $workspace = Workspace::create(['name' => 'Docs', 'slug' => 'docs-1', 'owner_id' => $owner->id]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);

        $board = Board::create(['workspace_id' => $workspace->id, 'created_by' => $owner->id, 'name' => 'Specs']);
        $list = BoardList::create(['board_id' => $board->id, 'name' => 'To Do', 'slug' => 'todo', 'position' => 0]);
        $card = Card::create(['board_id' => $board->id, 'list_id' => $list->id, 'created_by' => $owner->id, 'title' => 'Upload Spec']);

        $file = UploadedFile::fake()->create('spec.pdf', 100, 'application/pdf');

        $res = $this->actingAs($owner)
            ->postJson(route('attachments.store', [$workspace->id, $board->id, $card->id]), [
                'file' => $file,
            ])
            ->assertCreated();

        $attachmentId = $res->json('attachment.id');

        // Authorized member can download
        $this->actingAs($owner)
            ->get(route('attachments.download', [$workspace->id, $board->id, $card->id, $attachmentId]))
            ->assertOk();

        // Outsider is forbidden from downloading
        $this->actingAs($outsider)
            ->get(route('attachments.download', [$workspace->id, $board->id, $card->id, $attachmentId]))
            ->assertForbidden();
    }
}
