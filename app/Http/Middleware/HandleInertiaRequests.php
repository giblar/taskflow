<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        $workspaces = $user
            ? $user->workspaces()
                ->whereNull('workspaces.archived_at')
                ->withCount(['boards' => fn ($q) => $q->where('is_archived', false)])
                ->orderBy('workspaces.name')
                ->get()
                ->map(fn ($ws) => [
                    'id' => $ws->id,
                    'name' => $ws->name,
                    'slug' => $ws->slug,
                    'color' => $ws->color,
                    'role' => $ws->pivot->role,
                    'boards_count' => $ws->boards_count,
                ])
            : [];

        $unreadNotificationsCount = $user ? $user->unreadNotifications()->count() : 0;
        $recentNotifications = $user
            ? $user->notifications()->latest()->limit(15)->get()->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'data' => $n->data,
                'read_at' => $n->read_at?->toIso8601String(),
                'created_at' => $n->created_at?->toIso8601String(),
            ])
            : [];

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'avatar_color' => $user->avatar_color,
                    'bio' => $user->bio,
                ] : null,
            ],
            'workspaces' => $workspaces,
            'notifications' => [
                'unread_count' => $unreadNotificationsCount,
                'items' => $recentNotifications,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'info' => fn () => $request->session()->get('info'),
            ],
        ];
    }
}
