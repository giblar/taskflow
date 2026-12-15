<?php

use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AttachmentController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\AutomationController;
use App\Http\Controllers\BoardController;
use App\Http\Controllers\BoardListController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\CardController;
use App\Http\Controllers\ChecklistController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\WorkspaceController;
use Illuminate\Support\Facades\Route;

// Guest routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::get('/forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
    Route::post('/forgot-password', [AuthController::class, 'sendResetLink'])->middleware('throttle:6,1')->name('password.email');
    Route::get('/reset-password/{token}', [AuthController::class, 'showResetPassword'])->name('password.reset');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:6,1')->name('password.update');
});

// Authenticated routes
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/', [WorkspaceController::class, 'home'])->name('home');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    // Notifications
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

    // Command palette quick search
    Route::get('/search/quick', [SearchController::class, 'quick'])->name('search.quick');

    // Workspaces
    Route::get('/workspaces', [WorkspaceController::class, 'index'])->name('workspaces.index');
    Route::post('/workspaces', [WorkspaceController::class, 'store'])->name('workspaces.store');

    Route::prefix('/workspaces/{workspace}')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('workspaces.dashboard');
        Route::get('/settings', [WorkspaceController::class, 'settings'])->name('workspaces.settings');
        Route::put('/settings', [WorkspaceController::class, 'update'])->name('workspaces.update');
        Route::delete('/', [WorkspaceController::class, 'destroy'])->name('workspaces.destroy');

        // Workspace members
        Route::post('/members', [WorkspaceController::class, 'inviteMember'])->name('workspaces.members.invite');
        Route::put('/members/{user}', [WorkspaceController::class, 'updateMemberRole'])->name('workspaces.members.update');
        Route::delete('/members/{user}', [WorkspaceController::class, 'removeMember'])->name('workspaces.members.remove');

        // Calendar, Analytics, Search, Automations
        Route::get('/calendar', [CalendarController::class, 'index'])->name('workspaces.calendar');
        Route::get('/analytics', [AnalyticsController::class, 'index'])->name('workspaces.analytics');
        Route::get('/search', [SearchController::class, 'index'])->name('workspaces.search');

        Route::get('/automations', [AutomationController::class, 'index'])->name('automations.index');
        Route::post('/automations', [AutomationController::class, 'store'])->name('automations.store');
        Route::post('/automations/{automation}/toggle', [AutomationController::class, 'toggle'])->name('automations.toggle');
        Route::delete('/automations/{automation}', [AutomationController::class, 'destroy'])->name('automations.destroy');

        // Boards
        Route::get('/boards', [BoardController::class, 'index'])->name('boards.index');
        Route::post('/boards', [BoardController::class, 'store'])->name('boards.store');
        Route::get('/boards/{board}', [BoardController::class, 'show'])->name('boards.show');
        Route::put('/boards/{board}', [BoardController::class, 'update'])->name('boards.update');
        Route::post('/boards/{board}/archive', [BoardController::class, 'toggleArchive'])->name('boards.archive');
        Route::delete('/boards/{board}', [BoardController::class, 'destroy'])->name('boards.destroy');
        Route::post('/boards/{board}/labels', [CardController::class, 'createLabel'])->name('boards.labels.store');

        // Lists
        Route::post('/boards/{board}/lists', [BoardListController::class, 'store'])->name('lists.store');
        Route::put('/boards/{board}/lists/reorder', [BoardListController::class, 'reorder'])->name('lists.reorder');
        Route::put('/boards/{board}/lists/{list}', [BoardListController::class, 'update'])->name('lists.update');
        Route::delete('/boards/{board}/lists/{list}', [BoardListController::class, 'destroy'])->name('lists.destroy');

        // Cards
        Route::post('/boards/{board}/cards', [CardController::class, 'store'])->name('cards.store');
        Route::get('/boards/{board}/cards/{card}', [CardController::class, 'show'])->name('cards.show');
        Route::put('/boards/{board}/cards/{card}', [CardController::class, 'update'])->name('cards.update');
        Route::put('/boards/{board}/cards/{card}/move', [CardController::class, 'move'])->name('cards.move');
        Route::delete('/boards/{board}/cards/{card}', [CardController::class, 'destroy'])->name('cards.destroy');

        // Card Dependencies
        Route::post('/boards/{board}/cards/{card}/dependencies', [CardController::class, 'addDependency'])->name('cards.dependencies.store');
        Route::delete('/boards/{board}/cards/{card}/dependencies/{prerequisite}', [CardController::class, 'removeDependency'])->name('cards.dependencies.destroy');

        // Checklists
        Route::post('/boards/{board}/cards/{card}/checklists', [ChecklistController::class, 'store'])->name('checklists.store');
        Route::delete('/boards/{board}/cards/{card}/checklists/{checklist}', [ChecklistController::class, 'destroy'])->name('checklists.destroy');
        Route::post('/boards/{board}/cards/{card}/checklists/{checklist}/items', [ChecklistController::class, 'storeItem'])->name('checklists.items.store');
        Route::post('/boards/{board}/cards/{card}/checklist-items/{item}/toggle', [ChecklistController::class, 'toggleItem'])->name('checklists.items.toggle');
        Route::delete('/boards/{board}/cards/{card}/checklist-items/{item}', [ChecklistController::class, 'destroyItem'])->name('checklists.items.destroy');

        // Comments
        Route::post('/boards/{board}/cards/{card}/comments', [CommentController::class, 'store'])->name('comments.store');
        Route::put('/boards/{board}/cards/{card}/comments/{comment}', [CommentController::class, 'update'])->name('comments.update');
        Route::delete('/boards/{board}/cards/{card}/comments/{comment}', [CommentController::class, 'destroy'])->name('comments.destroy');

        // Attachments
        Route::post('/boards/{board}/cards/{card}/attachments', [AttachmentController::class, 'store'])->name('attachments.store');
        Route::get('/boards/{board}/cards/{card}/attachments/{attachment}/download', [AttachmentController::class, 'download'])->name('attachments.download');
        Route::delete('/boards/{board}/cards/{card}/attachments/{attachment}', [AttachmentController::class, 'destroy'])->name('attachments.destroy');
    });
});
