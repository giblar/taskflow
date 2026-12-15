<?php

namespace App\Http\Controllers;

use App\Models\Workspace;
use App\Services\AnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        protected AnalyticsService $analyticsService,
    ) {}

    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $metrics = $this->analyticsService->getWorkspaceMetrics($workspace);

        $boards = $workspace->boards()
            ->where('is_archived', false)
            ->withCount(['cards' => fn ($q) => $q->where('is_archived', false)])
            ->latest('updated_at')
            ->limit(6)
            ->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'name' => $b->name,
                'description' => $b->description,
                'color' => $b->color,
                'cards_count' => $b->cards_count,
            ]);

        return Inertia::render('Dashboard/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'slug' => $workspace->slug,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
                'can_edit' => $workspace->userCanEdit($request->user()),
            ],
            'boards' => $boards,
            'metrics' => $metrics,
        ]);
    }
}
