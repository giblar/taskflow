<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Workspace;
use App\Notifications\TaskflowNotification;
use App\Services\ActivityService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkspaceController extends Controller
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function home(Request $request): RedirectResponse
    {
        $workspace = $request->user()
            ->workspaces()
            ->whereNull('workspaces.archived_at')
            ->orderBy('workspaces.id')
            ->first();

        if ($workspace) {
            return redirect()->route('workspaces.dashboard', $workspace->id);
        }

        return redirect()->route('workspaces.index');
    }

    public function index(Request $request): Response
    {
        $workspaces = $request->user()
            ->workspaces()
            ->withCount(['boards' => fn ($q) => $q->where('is_archived', false), 'members'])
            ->latest('workspaces.updated_at')
            ->get()
            ->map(fn ($ws) => [
                'id' => $ws->id,
                'name' => $ws->name,
                'slug' => $ws->slug,
                'description' => $ws->description,
                'color' => $ws->color,
                'role' => $ws->pivot->role,
                'boards_count' => $ws->boards_count,
                'members_count' => $ws->members_count,
                'archived_at' => $ws->archived_at?->toIso8601String(),
            ]);

        return Inertia::render('Workspaces/Index', [
            'allWorkspaces' => $workspaces,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['nullable', 'string', 'max:20'],
        ]);

        $slug = Str::slug($validated['name']).'-'.Str::lower(Str::random(5));

        $workspace = Workspace::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'owner_id' => $request->user()->id,
            'color' => $validated['color'] ?? '#FF5C00',
        ]);

        $workspace->members()->attach($request->user()->id, [
            'role' => Workspace::ROLE_OWNER,
        ]);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'workspace.created',
            "{$request->user()->name} created workspace \"{$workspace->name}\"",
        );

        return redirect()->route('workspaces.dashboard', $workspace->id)
            ->with('success', "Workspace \"{$workspace->name}\" created.");
    }

    public function settings(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $members = $workspace->members()
            ->orderByRaw("CASE workspace_members.role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'member' THEN 3 ELSE 4 END")
            ->get()
            ->map(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'avatar_color' => $u->avatar_color,
                'role' => $u->pivot->role,
                'joined_at' => $u->pivot->joined_at,
            ]);

        return Inertia::render('Workspaces/Settings', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'slug' => $workspace->slug,
                'description' => $workspace->description,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
                'can_manage' => $workspace->userIsAdmin($request->user()),
                'is_owner' => $workspace->getUserRole($request->user()) === Workspace::ROLE_OWNER,
            ],
            'members' => $members,
        ]);
    }

    public function update(Request $request, Workspace $workspace): RedirectResponse
    {
        $this->authorize('update', $workspace);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['required', 'string', 'max:20'],
        ]);

        $workspace->update($validated);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'workspace.updated',
            "{$request->user()->name} updated workspace settings",
        );

        return back()->with('success', 'Workspace settings saved.');
    }

    public function destroy(Request $request, Workspace $workspace): RedirectResponse
    {
        $this->authorize('delete', $workspace);

        $name = $workspace->name;
        $workspace->delete();

        return redirect()->route('workspaces.index')
            ->with('success', "Workspace \"{$name}\" deleted.");
    }

    public function inviteMember(Request $request, Workspace $workspace): RedirectResponse
    {
        $this->authorize('manageMembers', $workspace);

        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'role' => ['required', Rule::in([Workspace::ROLE_ADMIN, Workspace::ROLE_MEMBER, Workspace::ROLE_VIEWER])],
        ], [
            'email.exists' => 'No registered TASKFLOW user found with that email.',
        ]);

        $member = User::where('email', $validated['email'])->firstOrFail();

        if ($workspace->hasMember($member)) {
            return back()->withErrors(['email' => 'This user is already a member of the workspace.']);
        }

        $workspace->members()->attach($member->id, [
            'role' => $validated['role'],
            'joined_at' => now(),
        ]);

        $member->notify(new TaskflowNotification(
            title: 'Workspace Invitation',
            message: "{$request->user()->name} added you to \"{$workspace->name}\" as {$validated['role']}.",
            category: 'workspace',
            actionUrl: route('workspaces.dashboard', $workspace->id),
        ));

        $this->activityService->log(
            $workspace,
            $request->user(),
            'member.invited',
            "{$request->user()->name} added {$member->name} as {$validated['role']}",
        );

        return back()->with('success', "{$member->name} added to workspace.");
    }

    public function updateMemberRole(Request $request, Workspace $workspace, User $user): RedirectResponse
    {
        $this->authorize('manageMembers', $workspace);

        if ((int) $workspace->owner_id === (int) $user->id) {
            return back()->withErrors(['role' => 'Cannot change the workspace owner role.']);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in([Workspace::ROLE_ADMIN, Workspace::ROLE_MEMBER, Workspace::ROLE_VIEWER])],
        ]);

        $workspace->members()->updateExistingPivot($user->id, ['role' => $validated['role']]);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'member.role_updated',
            "{$request->user()->name} changed {$user->name}'s role to {$validated['role']}",
        );

        return back()->with('success', "Updated {$user->name}'s role.");
    }

    public function removeMember(Request $request, Workspace $workspace, User $user): RedirectResponse
    {
        $this->authorize('manageMembers', $workspace);

        if ((int) $workspace->owner_id === (int) $user->id) {
            return back()->withErrors(['member' => 'Cannot remove the workspace owner.']);
        }

        $workspace->members()->detach($user->id);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'member.removed',
            "{$request->user()->name} removed {$user->name} from the workspace",
        );

        return back()->with('success', "{$user->name} removed.");
    }
}
