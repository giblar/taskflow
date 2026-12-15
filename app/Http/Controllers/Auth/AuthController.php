<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login', [
            'status' => session('status'),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return back()->withErrors([
                'email' => 'The provided credentials do not match our records.',
            ])->onlyInput('email');
        }

        $request->session()->regenerate();

        return redirect()->intended(route('home'));
    }

    public function showRegister(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);

        $colors = ['#FF5C00', '#3B82F6', '#A855F7', '#22C55E', '#FACC15'];
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'avatar_color' => $colors[array_rand($colors)],
        ]);

        // Provision a starter personal workspace and board
        $slugBase = Str::slug($user->name.'-workspace') ?: 'workspace';
        $slug = $slugBase.'-'.Str::lower(Str::random(5));

        $workspace = Workspace::create([
            'name' => "{$user->name}'s Workspace",
            'slug' => $slug,
            'description' => 'Your personal TASKFLOW workspace.',
            'owner_id' => $user->id,
            'color' => '#FF5C00',
        ]);

        $workspace->members()->attach($user->id, ['role' => Workspace::ROLE_OWNER]);

        $board = Board::create([
            'workspace_id' => $workspace->id,
            'created_by' => $user->id,
            'name' => 'Getting Started',
            'description' => 'Your first Kanban board.',
            'color' => '#FF5C00',
        ]);

        foreach ([
            ['name' => 'Backlog', 'slug' => 'backlog', 'color' => '#5A5A5A', 'position' => 0, 'is_done_list' => false],
            ['name' => 'To Do', 'slug' => 'todo', 'color' => '#111111', 'position' => 1, 'is_done_list' => false],
            ['name' => 'In Progress', 'slug' => 'in_progress', 'color' => '#3B82F6', 'position' => 2, 'is_done_list' => false],
            ['name' => 'In Review', 'slug' => 'in_review', 'color' => '#FACC15', 'position' => 3, 'is_done_list' => false],
            ['name' => 'Done', 'slug' => 'done', 'color' => '#22C55E', 'position' => 4, 'is_done_list' => true],
        ] as $listData) {
            BoardList::create(['board_id' => $board->id, ...$listData]);
        }

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('workspaces.dashboard', $workspace->id)
            ->with('success', 'Welcome to TASKFLOW! Your workspace is ready.');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    public function showForgotPassword(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    public function sendResetLink(Request $request): RedirectResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        Password::sendResetLink($request->only('email'));

        return back()->with('status', 'If that email exists in our system, a password reset link has been sent.');
    }

    public function showResetPassword(Request $request, string $token): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'token' => $token,
            'email' => $request->query('email', ''),
        ]);
    }

    public function resetPassword(Request $request): RedirectResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('login')->with('status', 'Your password has been reset.');
        }

        return back()->withErrors(['email' => __($status)]);
    }
}
