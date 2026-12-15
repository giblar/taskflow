<?php

namespace Tests\Feature;

use App\Models\Automation;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DependencyAndAutomationTest extends TestCase
{
    use RefreshDatabase;

    public function test_circular_dependency_is_blocked_and_incomplete_prereq_prevents_completion(): void
    {
        $owner = User::factory()->create();
        $workspace = Workspace::create(['name' => 'Deps', 'slug' => 'deps-1', 'owner_id' => $owner->id]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);

        $board = Board::create(['workspace_id' => $workspace->id, 'created_by' => $owner->id, 'name' => 'Core']);
        $todo = BoardList::create(['board_id' => $board->id, 'name' => 'To Do', 'slug' => 'todo', 'position' => 0]);
        $done = BoardList::create(['board_id' => $board->id, 'name' => 'Done', 'slug' => 'done', 'position' => 1, 'is_done_list' => true]);

        $taskA = Card::create(['board_id' => $board->id, 'list_id' => $todo->id, 'created_by' => $owner->id, 'title' => 'Task A']);
        $taskB = Card::create(['board_id' => $board->id, 'list_id' => $todo->id, 'created_by' => $owner->id, 'title' => 'Task B']);
        $taskC = Card::create(['board_id' => $board->id, 'list_id' => $todo->id, 'created_by' => $owner->id, 'title' => 'Task C']);

        // B depends on A
        $this->actingAs($owner)
            ->postJson(route('cards.dependencies.store', [$workspace->id, $board->id, $taskB->id]), [
                'depends_on_card_id' => $taskA->id,
            ])
            ->assertOk();

        // C depends on B
        $this->actingAs($owner)
            ->postJson(route('cards.dependencies.store', [$workspace->id, $board->id, $taskC->id]), [
                'depends_on_card_id' => $taskB->id,
            ])
            ->assertOk();

        // A depends on C -> circular! Must fail with 422
        $this->actingAs($owner)
            ->postJson(route('cards.dependencies.store', [$workspace->id, $board->id, $taskA->id]), [
                'depends_on_card_id' => $taskC->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('depends_on_card_id');

        // Moving B to Done while A is incomplete must fail with 422
        $this->actingAs($owner)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $taskB->id]), [
                'list_id' => $done->id,
                'position' => 0,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        // Complete A first, then B can move to Done
        $this->actingAs($owner)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $taskA->id]), [
                'list_id' => $done->id,
                'position' => 0,
            ])
            ->assertOk();

        $this->actingAs($owner)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $taskB->id]), [
                'list_id' => $done->id,
                'position' => 1,
            ])
            ->assertOk();

        $this->assertEquals('done', $taskB->fresh()->status);
    }

    public function test_automation_executes_when_card_moves_to_in_review_and_overdue_command_marks_cards(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $workspace = Workspace::create(['name' => 'Auto', 'slug' => 'auto-1', 'owner_id' => $owner->id]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);
        $workspace->members()->attach($member->id, ['role' => Workspace::ROLE_MEMBER]);

        $board = Board::create(['workspace_id' => $workspace->id, 'created_by' => $owner->id, 'name' => 'Ops']);
        $todo = BoardList::create(['board_id' => $board->id, 'name' => 'To Do', 'slug' => 'todo', 'position' => 0]);
        $inReview = BoardList::create(['board_id' => $board->id, 'name' => 'In Review', 'slug' => 'in_review', 'position' => 1]);

        $automation = Automation::create([
            'workspace_id' => $workspace->id,
            'board_id' => $board->id,
            'created_by' => $owner->id,
            'name' => 'Notify reviewers',
            'trigger_type' => Automation::TRIGGER_CARD_MOVED_TO_LIST,
            'trigger_config' => ['list_name' => 'In Review'],
            'action_type' => Automation::ACTION_NOTIFY_REVIEWERS,
            'is_active' => true,
        ]);

        $card = Card::create([
            'board_id' => $board->id,
            'list_id' => $todo->id,
            'created_by' => $member->id,
            'title' => 'Release Checklist',
            'due_date' => now()->subDay(),
        ]);

        $this->actingAs($member)
            ->putJson(route('cards.move', [$workspace->id, $board->id, $card->id]), [
                'list_id' => $inReview->id,
                'position' => 0,
            ])
            ->assertOk();

        $this->assertEquals(1, $automation->fresh()->runs_count);
        $this->assertCount(1, $owner->fresh()->notifications);

        // Overdue command
        $this->artisan('taskflow:process-overdue')->assertSuccessful();
        $this->assertTrue($card->fresh()->is_overdue);
    }
}
