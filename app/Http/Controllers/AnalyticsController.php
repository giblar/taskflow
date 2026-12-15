<?php

namespace App\Http\Controllers;

use App\Models\Workspace;
use App\Services\AnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function __construct(
        protected AnalyticsService $analyticsService,
    ) {}

    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        return Inertia::render('Analytics/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
            ],
            'metrics' => $this->analyticsService->getWorkspaceMetrics($workspace),
        ]);
    }
}
