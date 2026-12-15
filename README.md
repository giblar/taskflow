# TASKFLOW

TASKFLOW is a project management and team collaboration platform for individuals and teams. It combines Notion-like structure, Linear-like keyboard speed, and Trello-like Kanban flexibility, presented in a soft neobrutalist visual style: warm cream surfaces, crisp 2px black borders, hard offset shadows, bold typography, and purposeful motion.

## Overview

Work is organized in a simple hierarchy:

```
Workspace
  └── Board
       └── List
            └── Card (assignees, labels, checklists, comments,
                      attachments, due date, dependencies, activity)
```

### Features

- **Authentication**: registration, login, logout, password reset, and profile management.
- **Workspaces**: create and switch workspaces, invite members, and manage roles (Owner, Admin, Member, Viewer). Authorization is enforced on the backend through Laravel policies.
- **Boards and lists**: boards start with a default workflow (Backlog, To Do, In Progress, In Review, Done). Lists can be added, renamed, reordered, and archived.
- **Cards**: title, description, priority, status, start and due dates, assignees, labels, checklists, comments, attachments, and activity history.
- **Drag and drop**: cards move within and between lists, and lists can be reordered. Positions are saved in database transactions.
- **Task dependencies**: a card cannot be completed while a blocking card is unfinished. Circular dependencies are rejected.
- **Collaboration**: comments with `@mentions`, validated file attachments with protected downloads, in-app notifications, and real-time board updates through Laravel Reverb.
- **Dashboard**: total, completed, in-progress, and overdue counts, upcoming deadlines, member workload, and a recent activity feed.
- **Calendar**: monthly and weekly views of due dates, with overdue tasks highlighted.
- **Analytics**: completion rate, average completion time, overdue percentage, weekly productivity, and distribution by status and priority.
- **Automation engine**: rules such as "when a card moves to Done, record the completion time" or "when a card moves to In Review, notify reviewers". A scheduled command marks overdue cards.
- **Global search**: search across boards and cards, with filters for status, priority, assignee, and overdue.
- **Keyboard-first UX**:

| Shortcut | Action |
|---|---|
| `Cmd+K` / `Ctrl+K` | Open the command palette |
| `C` | Create a task on the current board |
| `E` | Edit the focused card |
| Arrow keys | Move focus between cards and lists |
| `Esc` | Close a modal or cancel |
| `?` | Show the shortcut guide |

## Tech Stack

- **Backend**: Laravel 13 (PHP 8.3+), Inertia.js, Laravel Reverb
- **Database**: MySQL
- **Frontend**: React (JavaScript), Tailwind CSS v4, dnd-kit, lucide-react
- **Testing**: PHPUnit (backend), Vitest with Testing Library (frontend)

## Project Documentation

- [PRD.md](PRD.md): product requirements
- [ARCHITECTURE.md](ARCHITECTURE.md): backend and frontend architecture
- [DATABASE.md](DATABASE.md): database schema
- [DESIGN_TOKENS.md](DESIGN_TOKENS.md): colors, typography, spacing, and motion tokens
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md): development phases
- [PROGRESS.md](PROGRESS.md): progress log

## Getting Started

### Requirements

- PHP 8.3 or newer
- Composer
- Node.js 20 or newer, and npm
- MySQL 8 (or a compatible MariaDB)

### Installation

1. Install the dependencies:

   ```bash
   composer install
   npm install
   ```

2. Create the environment file and the application key:

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. Create an empty MySQL database (for example `taskflow`), then set the connection in `.env`:

   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=taskflow
   DB_USERNAME=root
   DB_PASSWORD=
   ```

4. Run the migrations and load the sample data:

   ```bash
   php artisan migrate --seed
   ```

   To wipe the database and reseed it from scratch:

   ```bash
   php artisan migrate:fresh --seed
   ```

### Running the Application

Start the Laravel server and the Vite dev server in two terminals:

```bash
php artisan serve
```

```bash
npm run dev
```

Then open http://localhost:8000.

### Demo Account

The seeder creates two workspaces, four boards, and about 40 tasks with comments, checklists, dependencies, automations, and notifications.

| Email | Password | Role |
|---|---|---|
| `demo@taskflow.app` | `password` | Owner |

Other seeded users (`maya@`, `kai@`, `dina@`, `raka@taskflow.app`) use the same password and have different roles, so you can test permissions.

### Real-Time Updates (Optional)

The app works without a WebSocket server. Real-time board updates and live notifications need Laravel Reverb:

1. Install Reverb's configuration and keys:

   ```bash
   php artisan reverb:install
   ```

2. Make sure `.env` contains `BROADCAST_CONNECTION=reverb` and the `REVERB_*` and `VITE_REVERB_*` values.

3. Start the Reverb server and a queue worker:

   ```bash
   php artisan reverb:start
   php artisan queue:work
   ```

4. Restart `npm run dev` so Vite picks up the new `VITE_REVERB_*` values.

### Scheduled Tasks

The `taskflow:process-overdue` command marks overdue cards and runs overdue automations. It is scheduled every 15 minutes. Run the scheduler locally with:

```bash
php artisan schedule:work
```

You can also run the command once:

```bash
php artisan taskflow:process-overdue
```

## Testing

Run the backend tests:

```bash
php artisan test
```

Run the frontend tests:

```bash
npm test
```

Build the production assets:

```bash
npm run build
```

## License

MIT
