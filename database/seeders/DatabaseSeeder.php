<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\Automation;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\Checklist;
use App\Models\ChecklistItem;
use App\Models\Comment;
use App\Models\Label;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\TaskflowNotification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Users (Main Demo Account + 4 Teammates)
        $demo = User::create([
            'name' => 'Alex Rivera',
            'email' => 'demo@taskflow.app',
            'password' => Hash::make('password'),
            'avatar_color' => '#FF5C00',
            'bio' => 'Product Lead & Founder of TASKFLOW.',
            'email_verified_at' => now(),
        ]);

        $maya = User::create([
            'name' => 'Maya Lin',
            'email' => 'maya@taskflow.app',
            'password' => Hash::make('password'),
            'avatar_color' => '#A855F7',
            'bio' => 'Design Systems & Motion Designer.',
            'email_verified_at' => now(),
        ]);

        $kai = User::create([
            'name' => 'Kai Chen',
            'email' => 'kai@taskflow.app',
            'password' => Hash::make('password'),
            'avatar_color' => '#3B82F6',
            'bio' => 'Senior Full-Stack Engineer.',
            'email_verified_at' => now(),
        ]);

        $dina = User::create([
            'name' => 'Dina Pratama',
            'email' => 'dina@taskflow.app',
            'password' => Hash::make('password'),
            'avatar_color' => '#22C55E',
            'bio' => 'QA Automation & Release Manager.',
            'email_verified_at' => now(),
        ]);

        $raka = User::create([
            'name' => 'Raka Wijaya',
            'email' => 'raka@taskflow.app',
            'password' => Hash::make('password'),
            'avatar_color' => '#EF4444',
            'bio' => 'Growth & Product Marketing.',
            'email_verified_at' => now(),
        ]);

        // 2. Workspaces
        $hq = Workspace::create([
            'name' => 'Taskflow HQ',
            'slug' => 'taskflow-hq',
            'description' => 'Core product engineering, Soft Neobrutalist design system, and launch operations.',
            'owner_id' => $demo->id,
            'color' => '#FF5C00',
        ]);

        $hq->members()->attach([
            $demo->id => ['role' => Workspace::ROLE_OWNER],
            $maya->id => ['role' => Workspace::ROLE_ADMIN],
            $kai->id => ['role' => Workspace::ROLE_MEMBER],
            $dina->id => ['role' => Workspace::ROLE_MEMBER],
            $raka->id => ['role' => Workspace::ROLE_VIEWER],
        ]);

        $growth = Workspace::create([
            'name' => 'Marketing & Growth',
            'slug' => 'marketing-growth',
            'description' => 'Launch campaigns, landing pages, community outreach, and content calendar.',
            'owner_id' => $demo->id,
            'color' => '#A855F7',
        ]);

        $growth->members()->attach([
            $demo->id => ['role' => Workspace::ROLE_OWNER],
            $raka->id => ['role' => Workspace::ROLE_ADMIN],
            $maya->id => ['role' => Workspace::ROLE_MEMBER],
        ]);

        // 3. Boards in Taskflow HQ
        $productBoard = $this->createBoardWithDefaultLists(
            $hq,
            $demo,
            'Product Launch v1.0',
            'End-to-end roadmap for our Soft Neobrutalist SaaS release.',
            '#FF5C00'
        );

        $designBoard = $this->createBoardWithDefaultLists(
            $hq,
            $maya,
            'Design System & Motion',
            'Neobrutalist tokens, tactile press states, and micro-interaction specs.',
            '#A855F7'
        );

        $infraBoard = $this->createBoardWithDefaultLists(
            $hq,
            $kai,
            'Backend & Infrastructure',
            'MySQL indexing, Laravel Reverb scaling, queue workers, and security hardening.',
            '#3B82F6'
        );

        // Board in Marketing & Growth
        $campaignBoard = $this->createBoardWithDefaultLists(
            $growth,
            $raka,
            'Q4 Launch Campaign',
            'Product Hunt launch, social media teasers, and onboarding emails.',
            '#22C55E'
        );

        // 4. Labels for Product Launch Board
        $lblDesign = Label::create(['workspace_id' => $hq->id, 'board_id' => $productBoard['board']->id, 'name' => 'Design', 'color' => '#A855F7']);
        $lblBackend = Label::create(['workspace_id' => $hq->id, 'board_id' => $productBoard['board']->id, 'name' => 'Backend', 'color' => '#3B82F6']);
        $lblMotion = Label::create(['workspace_id' => $hq->id, 'board_id' => $productBoard['board']->id, 'name' => 'Motion', 'color' => '#FF5C00']);
        $lblQA = Label::create(['workspace_id' => $hq->id, 'board_id' => $productBoard['board']->id, 'name' => 'QA', 'color' => '#22C55E']);
        $lblBug = Label::create(['workspace_id' => $hq->id, 'board_id' => $productBoard['board']->id, 'name' => 'Bug', 'color' => '#EF4444']);

        // 5. Rich Cards in Product Launch v1.0 (16 cards across all 5 columns)
        $pLists = $productBoard['lists'];
        $pCardsData = [
            // BACKLOG
            [
                'list' => 'backlog', 'title' => 'Mobile Gesture Swipe Between Columns',
                'description' => 'Allow horizontal swipe gestures with tactile snap points on narrow viewports.',
                'priority' => 'low', 'status' => 'backlog', 'due_days' => 12,
                'assignees' => [$maya->id], 'labels' => [$lblDesign->id, $lblMotion->id],
            ],
            [
                'list' => 'backlog', 'title' => 'Export Workspace Analytics to CSV',
                'description' => 'Generate downloadable weekly productivity and member workload reports.',
                'priority' => 'low', 'status' => 'backlog', 'due_days' => 14,
                'assignees' => [$kai->id], 'labels' => [$lblBackend->id],
            ],
            [
                'list' => 'backlog', 'title' => 'Custom Board Wallpaper Patterns',
                'description' => 'Subtle dot-grid and blueprint background options within the warm cream palette.',
                'priority' => 'low', 'status' => 'backlog', 'due_days' => 18,
                'assignees' => [$maya->id], 'labels' => [$lblDesign->id],
            ],

            // TO DO
            [
                'list' => 'todo', 'title' => 'Configure Real-Time Board Updates via Reverb',
                'description' => 'Broadcast card drag-and-drop and comment notifications to all connected workspace members.',
                'priority' => 'high', 'status' => 'todo', 'due_days' => 3,
                'assignees' => [$kai->id, $demo->id], 'labels' => [$lblBackend->id],
            ],
            [
                'list' => 'todo', 'title' => 'Fix Overdue Badge Timezone Alignment',
                'description' => 'Ensure due dates compare accurately against user local timezone on Calendar & Kanban views.',
                'priority' => 'urgent', 'status' => 'todo', 'due_days' => -2, 'overdue' => true,
                'assignees' => [$dina->id, $kai->id], 'labels' => [$lblBug->id, $lblQA->id],
            ],
            [
                'list' => 'todo', 'title' => 'Add Bulk Archive for Completed Cards',
                'description' => 'Provide one-click cleanup on the Done column after sprint retrospectives.',
                'priority' => 'medium', 'status' => 'todo', 'due_days' => 6,
                'assignees' => [$demo->id], 'labels' => [$lblBackend->id],
            ],
            [
                'list' => 'todo', 'title' => 'Verify Protected File Attachment Downloads',
                'description' => 'Audit cross-workspace 403 policies for PDF, image, and spreadsheet attachments.',
                'priority' => 'high', 'status' => 'todo', 'due_days' => -1, 'overdue' => true,
                'assignees' => [$dina->id], 'labels' => [$lblQA->id, $lblBackend->id],
            ],

            // IN PROGRESS
            [
                'list' => 'in_progress', 'title' => 'Build Kanban Drag-and-Drop Persistence',
                'description' => 'Use dnd-kit with subtle tilt, dashed accent drop target, spring settle (320ms), and transactional MySQL ordering.',
                'priority' => 'urgent', 'status' => 'in_progress', 'due_days' => 1,
                'assignees' => [$kai->id, $demo->id], 'labels' => [$lblBackend->id, $lblMotion->id],
                'checklist' => [
                    'title' => 'Drag & Drop Acceptance Criteria',
                    'items' => [
                        ['Cross-list drag & drop with optimistic UI', true],
                        ['Spring settle transition (320ms)', true],
                        ['Dashed --accent drop zone highlight', true],
                        ['Verify DB transaction ordering under concurrency', false],
                    ],
                ],
            ],
            [
                'list' => 'in_progress', 'title' => 'Polish Soft Neobrutalist Empty States',
                'description' => 'Add bespoke bordered SVG illustrations with entrance rotate and floating CTA.',
                'priority' => 'medium', 'status' => 'in_progress', 'due_days' => 2,
                'assignees' => [$maya->id], 'labels' => [$lblDesign->id, $lblMotion->id],
                'checklist' => [
                    'title' => 'Empty State Screens',
                    'items' => [
                        ['Workspaces empty state', true],
                        ['Boards empty state', true],
                        ['Automations empty state', false],
                    ],
                ],
            ],
            [
                'list' => 'in_progress', 'title' => 'Write Automated Role Permission Matrix Tests',
                'description' => 'Cover Owner, Admin, Member, and Viewer access boundaries across every route.',
                'priority' => 'high', 'status' => 'in_progress', 'due_days' => 4,
                'assignees' => [$dina->id], 'labels' => [$lblQA->id],
            ],

            // IN REVIEW
            [
                'list' => 'in_review', 'title' => 'Implement Command Palette (⌘K) Shortcuts',
                'description' => 'Global search across boards and tasks with 20ms staggered results and arrow key navigation.',
                'priority' => 'high', 'status' => 'in_review', 'due_days' => 0,
                'assignees' => [$demo->id, $kai->id], 'labels' => [$lblMotion->id, $lblDesign->id],
            ],
            [
                'list' => 'in_review', 'title' => 'Calendar Monthly & Weekly Deadline Views',
                'description' => 'Color-coded priority stripes, overdue pills, and direct deep-link into card detail modal.',
                'priority' => 'medium', 'status' => 'in_review', 'due_days' => 2,
                'assignees' => [$maya->id, $dina->id], 'labels' => [$lblDesign->id, $lblQA->id],
            ],

            // DONE (spread over past 6 days for lively Analytics Weekly Productivity chart)
            [
                'list' => 'done', 'title' => 'Define Soft Neobrutalism Design Tokens',
                'description' => 'Lock warm cream #FEF9EF, 2px ink borders, 4px hard shadows, and Space Grotesk + Inter typography.',
                'priority' => 'high', 'status' => 'done', 'due_days' => -5, 'completed_days_ago' => 5,
                'assignees' => [$maya->id], 'labels' => [$lblDesign->id],
            ],
            [
                'list' => 'done', 'title' => 'Set Up Normalized MySQL Schema (18 Tables)',
                'description' => 'Create migrations with composite indexes, unique constraints, and soft deletes.',
                'priority' => 'urgent', 'status' => 'done', 'due_days' => -4, 'completed_days_ago' => 4,
                'assignees' => [$kai->id], 'labels' => [$lblBackend->id],
            ],
            [
                'list' => 'done', 'title' => 'Implement Circular Dependency Guard',
                'description' => 'BFS graph traversal prevents A → B → C → A cycles and blocks premature completion.',
                'priority' => 'high', 'status' => 'done', 'due_days' => -2, 'completed_days_ago' => 2,
                'assignees' => [$kai->id, $demo->id], 'labels' => [$lblBackend->id, $lblQA->id],
            ],
            [
                'list' => 'done', 'title' => 'Build Tactile Checkbox & Pressable Button Kit',
                'description' => 'SVG stroke-dashoffset checkmark and spring release button states.',
                'priority' => 'medium', 'status' => 'done', 'due_days' => -1, 'completed_days_ago' => 1,
                'assignees' => [$maya->id], 'labels' => [$lblDesign->id, $lblMotion->id],
            ],
        ];

        $productCards = [];
        $posByList = [];
        foreach ($pCardsData as $data) {
            $slug = $data['list'];
            $pos = $posByList[$slug] ?? 0;
            $posByList[$slug] = $pos + 1;

            $completedAt = isset($data['completed_days_ago'])
                ? now()->subDays($data['completed_days_ago'])
                : null;

            $card = Card::create([
                'board_id' => $productBoard['board']->id,
                'list_id' => $pLists[$slug]->id,
                'created_by' => $demo->id,
                'title' => $data['title'],
                'description' => $data['description'],
                'priority' => $data['priority'],
                'status' => $data['status'],
                'position' => $pos,
                'start_date' => now()->subDays(3)->format('Y-m-d'),
                'due_date' => now()->addDays($data['due_days']),
                'completed_at' => $completedAt,
                'is_overdue' => $data['overdue'] ?? false,
                'created_at' => $completedAt ? $completedAt->copy()->subHours(rand(6, 36)) : now()->subDays(rand(1, 5)),
            ]);

            $card->assignees()->attach($data['assignees']);
            $card->labels()->attach($data['labels']);

            if (! empty($data['checklist'])) {
                $cl = Checklist::create([
                    'card_id' => $card->id,
                    'title' => $data['checklist']['title'],
                    'position' => 0,
                ]);
                foreach ($data['checklist']['items'] as $idx => [$itemTitle, $done]) {
                    ChecklistItem::create([
                        'checklist_id' => $cl->id,
                        'title' => $itemTitle,
                        'is_completed' => $done,
                        'position' => $idx,
                        'completed_at' => $done ? now()->subHours(rand(2, 24)) : null,
                    ]);
                }
            }

            $productCards[$data['title']] = $card;
        }

        // Dependencies in Product Launch v1.0
        $productCards['Configure Real-Time Board Updates via Reverb']
            ->dependencies()
            ->attach([$productCards['Build Kanban Drag-and-Drop Persistence']->id]);

        $productCards['Add Bulk Archive for Completed Cards']
            ->dependencies()
            ->attach([$productCards['Fix Overdue Badge Timezone Alignment']->id]);

        // Comments in Product Launch v1.0
        Comment::create([
            'card_id' => $productCards['Implement Command Palette (⌘K) Shortcuts']->id,
            'user_id' => $maya->id,
            'body' => 'Checked the ⌘K stagger timing — 20ms per item feels super crisp! @Alex ready for final sign-off.',
        ]);
        Comment::create([
            'card_id' => $productCards['Implement Command Palette (⌘K) Shortcuts']->id,
            'user_id' => $demo->id,
            'body' => 'Awesome work @Maya and @Kai! Tested Esc and arrow navigation, zero lag.',
        ]);
        Comment::create([
            'card_id' => $productCards['Build Kanban Drag-and-Drop Persistence']->id,
            'user_id' => $kai->id,
            'body' => 'Wrapped list & card position updates inside DB::transaction so concurrent drops stay consistent.',
        ]);
        Comment::create([
            'card_id' => $productCards['Fix Overdue Badge Timezone Alignment']->id,
            'user_id' => $dina->id,
            'body' => 'Reproduced on UTC+7! Adding a regression test case right after the fix lands.',
        ]);

        // 6. Seed Cards in Design System & Motion Board (8 cards)
        $this->seedSimpleCards($designBoard, $maya, [
            ['backlog', 'Iconography Stroke Consistency Audit', 'low', 10, [$maya->id]],
            ['todo', 'Create Focus Ring Accessibility Checklist', 'medium', 4, [$maya->id, $dina->id]],
            ['todo', 'Design Onboarding Tour Tooltip Cards', 'medium', 5, [$maya->id]],
            ['in_progress', 'Refine Modal Backdrop & Spring Scale Curve', 'high', 1, [$maya->id]],
            ['in_review', 'Verify Reduced-Motion Media Query Fallbacks', 'high', 2, [$maya->id, $dina->id]],
            ['done', 'Publish DESIGN_TOKENS.md Specification', 'high', -3, [$maya->id], 3],
            ['done', 'Build Shimmer Diagonal Skeleton Blocks', 'medium', -1, [$maya->id], 1],
            ['done', 'Finalize Status Pill Color Contrast (WCAG AA)', 'high', 0, [$maya->id, $demo->id], 0],
        ]);

        // 7. Seed Cards in Backend & Infrastructure Board (8 cards)
        $this->seedSimpleCards($infraBoard, $kai, [
            ['backlog', 'Evaluate Redis Cache Driver for Production', 'low', 15, [$kai->id]],
            ['todo', 'Set Up Automated Daily MySQL Backups', 'high', 3, [$kai->id]],
            ['todo', 'Add Rate Limiting to Search & Export Endpoints', 'medium', 5, [$kai->id]],
            ['in_progress', 'Tune Composite Indexes on cards & activities', 'high', 1, [$kai->id]],
            ['in_progress', 'Configure Reverb Supervisor Process', 'urgent', -1, [$kai->id, $demo->id], null, true],
            ['in_review', 'Review Attachment MIME & Size Validation', 'high', 1, [$dina->id, $kai->id]],
            ['done', 'Configure PHPUnit CI Pipeline', 'high', -2, [$dina->id], 2],
            ['done', 'Implement Overdue Card Scheduled Command', 'medium', 0, [$kai->id], 0],
        ]);

        // 8. Seed Cards in Marketing & Growth Workspace (6 cards)
        $this->seedSimpleCards($campaignBoard, $raka, [
            ['backlog', 'Draft Customer Case Study Template', 'low', 14, [$raka->id]],
            ['todo', 'Record 60-Second Soft Neobrutalism Demo Video', 'urgent', 2, [$raka->id, $maya->id]],
            ['in_progress', 'Prepare Product Hunt Launch Assets', 'high', 3, [$raka->id, $demo->id]],
            ['in_review', 'Proofread Launch Announcement Blog Post', 'medium', 1, [$demo->id, $raka->id]],
            ['done', 'Finalize Brand Tagline & Positioning', 'high', -4, [$raka->id, $demo->id], 4],
            ['done', 'Create Social Media Teaser Graphics', 'medium', -1, [$maya->id, $raka->id], 1],
        ]);

        // 9. Automations in Taskflow HQ
        Automation::create([
            'workspace_id' => $hq->id,
            'board_id' => $productBoard['board']->id,
            'created_by' => $demo->id,
            'name' => 'Record completion timestamp on Done',
            'trigger_type' => Automation::TRIGGER_CARD_MOVED_TO_LIST,
            'trigger_config' => ['list_name' => 'Done'],
            'action_type' => Automation::ACTION_MARK_COMPLETED,
            'is_active' => true,
            'runs_count' => 14,
            'last_run_at' => now()->subHours(3),
        ]);

        Automation::create([
            'workspace_id' => $hq->id,
            'board_id' => $productBoard['board']->id,
            'created_by' => $demo->id,
            'name' => 'Notify reviewers when moved to In Review',
            'trigger_type' => Automation::TRIGGER_CARD_MOVED_TO_LIST,
            'trigger_config' => ['list_name' => 'In Review'],
            'action_type' => Automation::ACTION_NOTIFY_REVIEWERS,
            'is_active' => true,
            'runs_count' => 9,
            'last_run_at' => now()->subHours(6),
        ]);

        Automation::create([
            'workspace_id' => $hq->id,
            'board_id' => null,
            'created_by' => $maya->id,
            'name' => 'Escalate priority when task becomes Overdue',
            'trigger_type' => Automation::TRIGGER_CARD_OVERDUE,
            'action_type' => Automation::ACTION_SET_PRIORITY,
            'action_config' => ['priority' => 'urgent'],
            'is_active' => true,
            'runs_count' => 3,
            'last_run_at' => now()->subDay(),
        ]);

        Automation::create([
            'workspace_id' => $hq->id,
            'board_id' => $infraBoard['board']->id,
            'created_by' => $kai->id,
            'name' => 'Notify assignee on new assignment',
            'trigger_type' => Automation::TRIGGER_CARD_ASSIGNED,
            'action_type' => Automation::ACTION_NOTIFY_ASSIGNEE,
            'is_active' => false,
            'runs_count' => 5,
            'last_run_at' => now()->subDays(2),
        ]);

        // 10. Activity History
        $activities = [
            [$demo, $productBoard['board'], 'board.created', 'Alex Rivera created board "Product Launch v1.0"', 5],
            [$maya, $productBoard['board'], 'card.moved', 'Maya Lin moved "Define Soft Neobrutalism Design Tokens" to Done', 4],
            [$kai, $productBoard['board'], 'card.moved', 'Kai Chen moved "Set Up Normalized MySQL Schema (18 Tables)" to Done', 3],
            [$kai, $productBoard['board'], 'card.dependency_added', 'Kai Chen linked "Configure Real-Time Board Updates via Reverb" as blocked by "Build Kanban Drag-and-Drop Persistence"', 2],
            [$maya, $productBoard['board'], 'comment.created', 'Maya Lin commented on "Implement Command Palette (⌘K) Shortcuts"', 1],
            [$dina, $infraBoard['board'], 'card.moved', 'Dina Pratama moved "Review Attachment MIME & Size Validation" to In Review', 1],
            [$demo, $productBoard['board'], 'automation.executed', 'Automation "Notify reviewers when moved to In Review" ran on "Implement Command Palette (⌘K) Shortcuts"', 0],
        ];

        foreach ($activities as [$actor, $board, $action, $desc, $daysAgo]) {
            Activity::create([
                'workspace_id' => $hq->id,
                'board_id' => $board->id,
                'user_id' => $actor->id,
                'action' => $action,
                'description' => $desc,
                'created_at' => now()->subDays($daysAgo)->subHours(rand(1, 5)),
            ]);
        }

        // 11. Notifications for the Demo Account
        $cmdCard = $productCards['Implement Command Palette (⌘K) Shortcuts'];
        $dndCard = $productCards['Build Kanban Drag-and-Drop Persistence'];

        $demo->notify(new TaskflowNotification(
            title: 'You were mentioned',
            message: 'Maya Lin mentioned you on "Implement Command Palette (⌘K) Shortcuts".',
            category: 'mention',
            actionUrl: "/workspaces/{$hq->id}/boards/{$productBoard['board']->id}?card={$cmdCard->id}",
        ));

        $demo->notify(new TaskflowNotification(
            title: 'Ready for Review',
            message: '"Implement Command Palette (⌘K) Shortcuts" moved to In Review.',
            category: 'review',
            actionUrl: "/workspaces/{$hq->id}/boards/{$productBoard['board']->id}?card={$cmdCard->id}",
        ));

        $demo->notify(new TaskflowNotification(
            title: 'Assigned to Task',
            message: 'Kai Chen assigned you to "Build Kanban Drag-and-Drop Persistence".',
            category: 'assignment',
            actionUrl: "/workspaces/{$hq->id}/boards/{$productBoard['board']->id}?card={$dndCard->id}",
        ));
    }

    protected function createBoardWithDefaultLists(
        Workspace $workspace,
        User $creator,
        string $name,
        string $description,
        string $color
    ): array {
        $board = Board::create([
            'workspace_id' => $workspace->id,
            'created_by' => $creator->id,
            'name' => $name,
            'description' => $description,
            'color' => $color,
        ]);

        $lists = [];
        foreach ([
            ['name' => 'Backlog', 'slug' => 'backlog', 'color' => '#5A5A5A', 'position' => 0, 'is_done_list' => false],
            ['name' => 'To Do', 'slug' => 'todo', 'color' => '#111111', 'position' => 1, 'is_done_list' => false],
            ['name' => 'In Progress', 'slug' => 'in_progress', 'color' => '#3B82F6', 'position' => 2, 'is_done_list' => false],
            ['name' => 'In Review', 'slug' => 'in_review', 'color' => '#FACC15', 'position' => 3, 'is_done_list' => false],
            ['name' => 'Done', 'slug' => 'done', 'color' => '#22C55E', 'position' => 4, 'is_done_list' => true],
        ] as $l) {
            $lists[$l['slug']] = BoardList::create(['board_id' => $board->id, ...$l]);
        }

        return ['board' => $board, 'lists' => $lists];
    }

    protected function seedSimpleCards(array $boardPack, User $creator, array $rows): void
    {
        $posByList = [];
        foreach ($rows as $row) {
            [$slug, $title, $priority, $dueDays, $assigneeIds] = $row;
            $completedDaysAgo = $row[5] ?? null;
            $isOverdue = $row[6] ?? false;

            $pos = $posByList[$slug] ?? 0;
            $posByList[$slug] = $pos + 1;

            $completedAt = ! is_null($completedDaysAgo) ? now()->subDays($completedDaysAgo) : null;

            $card = Card::create([
                'board_id' => $boardPack['board']->id,
                'list_id' => $boardPack['lists'][$slug]->id,
                'created_by' => $creator->id,
                'title' => $title,
                'description' => "Tracked under {$boardPack['board']->name}.",
                'priority' => $priority,
                'status' => $slug,
                'position' => $pos,
                'due_date' => now()->addDays($dueDays),
                'completed_at' => $completedAt,
                'is_overdue' => $isOverdue,
                'created_at' => $completedAt ? $completedAt->copy()->subHours(rand(6, 24)) : now()->subDays(rand(1, 5)),
            ]);

            $card->assignees()->attach($assigneeIds);
        }
    }
}
