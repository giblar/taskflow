<?php

namespace Tests\Feature;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BoardAndCardTest extends TestCase
{
    use RefreshDatabase;

    protected function createWorkspaceWithBoard(User $owner): array
    {
        $workspace = Workspace::create([
            'name' => 'Eng Workspace',
            'slug' => 'eng-ws-'.uniqid(),
            'owner_id' => $owner->id,
        ]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);

        $board = Board::create([
            'workspace_id' => $workspace->id,
            'created_by' => $owner->id,
            'name' => 'Sprint 1',
        ]);

        $todo = BoardList::create(['board_id' => $board->id, 'name' => 'To Do', 'slug' => 'todo', 'position' => 0]);
        $inProgress = BoardList::create(['board_id' => $board->id, 'name' => 'In Progress', 'slug' => 'in_progress', 'position' => 1]);
        $done = BoardList::create(['board_id' => $board->id, 'name' => 'Done', 'slug' => 'done', 'position' => 2, 'is_done_list' => true]);

        return [$workspace, $board, $todo, $inProgress, $done];
    }

    public function test_member_can_create_update_and_delete_card(): void
    {
        $owner = User::factory()->create();
        $assignee = User::factory()->create();
        [$workspace, $board, $todo] = $this->createWorkspaceWithBoard($owner);
        $workspace->members()->attach($assignee->id, ['role' => Workspace::ROLE_MEMBER]);

        $this->actingAs($owner)
            ->post(route('cards.store', [$workspace->id, $board->id]), [
                'list_id' => $todo->id,
                'title' => 'Build Kanban UI',
                'priority' => 'high',
                'assignee_ids' => [$assignee->id],
            ])
            ->assertRedirect();

        $card = Card::where('title', 'Build Kanban UI')->firstOrFail();
        $this->assertEquals('high', $card->priority);
        $this->assertTrue($card->assignees->contains('id', $assignee->id));
        $this->assertCount(1, $assignee->notifications);

        $this->actingAs($owner)
            ->putJson(route('cards.update', [$workspace->id, $board->id, $card->id]), [
                'title' => 'Build Kanban UI v2',
                'priority' => 'urgent',
            ])
            ->assertOk();

        $this->assertEquals('Build Kanban UI v2', $card->fresh()->title);
        $this->assertEquals('urgent', $card->fresh()->priority);

        $this->actingAs($owner)
            ->deleteJson(route('cards.destroy', [$workspace->id, $board->id, $card->id]))
            ->assertOk();

        $this->assertSoftDeleted('cards', ['id' => $card->id]);
    }

    public function test_drag_and_drop_card_move_persists_list_and_positions(): void
    {
        $owner = User::factory()->create();
        [$workspace, $board, $todo, $inProgress, $done] = $this->createWorkspaceWithBoard($owner);

        $cardA = Card::create(['board_id' => $board->id, 'list_id' => $todo->id, 'created_by' => $owner->id, 'title' => 'Card A', 'position' => 0]);
        $cardB = Card::create(['board_id' => $board->id, 'list_id' => $todo->id, 'created_by' => $owner->id, 'title' => 'Card B', 'position' => 1]);
        $cardC = Card::create(['board_id' => $board->id, 'list_id' => $inProgress->id, 'created_by' => $owner->id, 'title' => 'Card C', 'position' => 0]);

        // Move Card A to index 0 of In Progress
        $this->actingAs($owner)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $cardA->id]), [
                'list_id' => $inProgress->id,
                'position' => 0,
            ])
            ->assertOk();

        $this->assertEquals($inProgress->id, $cardA->fresh()->list_id);
        $this->assertEquals('in_progress', $cardA->fresh()->status);
        $this->assertEquals(0, $cardA->fresh()->position);
        $this->assertEquals(1, $cardC->fresh()->position);
        $this->assertEquals(0, $cardB->fresh()->position);

        // Move Card A to Done list
        $this->actingAs($owner)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $cardA->id]), [
                'list_id' => $done->id,
                'position' => 0,
            ])
            ->assertOk();

        $this->assertEquals('done', $cardA->fresh()->status);
        $this->assertNotNull($cardA->fresh()->completed_at);
    }
}
