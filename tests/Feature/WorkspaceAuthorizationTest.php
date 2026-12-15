<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkspaceAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_member_cannot_access_workspace_dashboard_or_settings(): void
    {
        $owner = User::factory()->create();
        $outsider = User::factory()->create();

        $workspace = Workspace::create([
            'name' => 'Secret HQ',
            'slug' => 'secret-hq',
            'owner_id' => $owner->id,
        ]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);

        $this->actingAs($outsider)
            ->get(route('workspaces.dashboard', $workspace->id))
            ->assertForbidden();

        $this->actingAs($outsider)
            ->get(route('workspaces.settings', $workspace->id))
            ->assertForbidden();
    }

    public function test_viewer_cannot_create_board_or_update_workspace(): void
    {
        $owner = User::factory()->create();
        $viewer = User::factory()->create();

        $workspace = Workspace::create([
            'name' => 'Design Team',
            'slug' => 'design-team',
            'owner_id' => $owner->id,
        ]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);
        $workspace->members()->attach($viewer->id, ['role' => Workspace::ROLE_VIEWER]);

        $this->actingAs($viewer)
            ->post(route('boards.store', $workspace->id), ['name' => 'Unauthorized Board'])
            ->assertForbidden();

        $this->actingAs($viewer)
            ->put(route('workspaces.update', $workspace->id), [
                'name' => 'Hacked',
                'color' => '#FF5C00',
            ])
            ->assertForbidden();
    }

    public function test_owner_can_invite_and_update_member_role(): void
    {
        $owner = User::factory()->create();
        $teammate = User::factory()->create();

        $workspace = Workspace::create([
            'name' => 'Core Team',
            'slug' => 'core-team',
            'owner_id' => $owner->id,
        ]);
        $workspace->members()->attach($owner->id, ['role' => Workspace::ROLE_OWNER]);

        $this->actingAs($owner)
            ->post(route('workspaces.members.invite', $workspace->id), [
                'email' => $teammate->email,
                'role' => Workspace::ROLE_MEMBER,
            ])
            ->assertRedirect();

        $this->assertEquals(Workspace::ROLE_MEMBER, $workspace->getUserRole($teammate));
        $this->assertCount(1, $teammate->notifications);

        $this->actingAs($owner)
            ->put(route('workspaces.members.update', [$workspace->id, $teammate->id]), [
                'role' => Workspace::ROLE_ADMIN,
            ])
            ->assertRedirect();

        $this->assertEquals(Workspace::ROLE_ADMIN, $workspace->getUserRole($teammate));
    }
}
