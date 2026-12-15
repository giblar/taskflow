# TASKFLOW — Product Requirements Document

## 1. Product Summary

TASKFLOW is a project management and team collaboration platform for
individuals and teams. It blends Notion-like structure, Linear-like speed,
and Trello-like flexibility — wrapped in a **neobrutalist** visual identity
that is bold, playful, tactile, and built for long working sessions.

TASKFLOW is not a CRUD app. It is a real SaaS product focused on:
- A delightful, unmistakable user experience.
- An interface with character (not a generic SaaS template).
- Reliable task management.
- Real-time collaboration.
- Scalable backend architecture.
- Maintainable, well-tested code.

## 2. Design Direction — Soft Neobrutalism

### 2.1 Philosophy

Neobrutalism in TASKFLOW is not just "thick borders + hard shadows".
It is **soft neobrutalism**: solid color blocks, crisp black borders,
offset hard shadows, bold typography — but with a **controlled palette**
and **disciplined hierarchy** so it stays comfortable for long sessions.

Core principles:
- **Bold, not loud.** High contrast, limited color count.
- **Tactile.** Every element feels pressable — offset shadows shift on
  hover/active.
- **Playful, not childish.** Strong character without becoming a toy.
- **Motion is meaning.** Every animation communicates state, never decor.
- **Functional first.** Neobrutalism never compromises readability.

### 2.2 Visual References

Study interaction patterns and structure from:
- Linear (speed, command palette, keyboard-first)
- Notion (content flexibility, hierarchy)
- Trello (drag-and-drop board)
- Gumroad, Figma Community, Neobrutalism.dev (visual language)

Do not copy their interfaces. Extract the principles.

### 2.3 Design Tokens

**Color Palette**

| Token           | Value     | Usage                              |
|-----------------|-----------|------------------------------------|
| `--bg-base`     | `#FEF9EF` | Main background (warm cream)       |
| `--bg-panel`    | `#FFFFFF` | Card, panel, modal                 |
| `--bg-muted`    | `#F4EFE4` | Secondary surface, hover           |
| `--ink`         | `#111111` | Primary text, border, shadow       |
| `--ink-muted`   | `#5A5A5A` | Secondary text                     |
| `--accent`      | `#FF5C00` | CTA, active state, focus           |
| `--accent-soft` | `#FFE4D1` | Soft accent background             |
| `--success`     | `#22C55E` | Done, completed                    |
| `--warning`     | `#FACC15` | In Review, warning                 |
| `--danger`      | `#EF4444` | Overdue, destructive               |
| `--info`        | `#3B82F6` | In Progress, informational         |
| `--purple`      | `#A855F7` | Labels, tag variants               |

Rules:
- Border is always `2px solid var(--ink)`.
- Default hard shadow: `4px 4px 0 var(--ink)`.
- Hover: shadow shifts to `2px 2px 0 var(--ink)` + translate `(2px, 2px)`.
- Active: shadow disappears + translate `(4px, 4px)`.
- No gradients. No blur shadows. No glassmorphism.

**Typography**

| Role         | Font           | Weight  | Size (desktop) | Tracking |
|--------------|----------------|---------|----------------|----------|
| Display / H1 | Space Grotesk  | 700     | 32–40px        | -0.02em  |
| H2           | Space Grotesk  | 700     | 24px           | -0.01em  |
| H3           | Space Grotesk  | 600     | 18px           | 0        |
| Body         | Inter          | 400/500 | 14–15px        | 0        |
| UI Label     | Inter          | 600     | 12–13px        | 0.02em   |
| Mono / Code  | JetBrains Mono | 500     | 13px           | 0        |

Rules:
- Headings always Space Grotesk bold.
- Body & UI always Inter.
- No font weight below 400.
- Uppercase only for small labels (badges, section headers) with wide tracking.

**Spacing Scale**
`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64` — never use values outside this scale.

**Radius**
- Small (badge, input): `6px`
- Medium (button, card): `10px`
- Large (modal, panel): `14px`
- Pill (tag, avatar): `999px`

### 2.4 Motion System

Motion is a first-class citizen in TASKFLOW. Every interaction has a
purposeful, tactile response. The system below is mandatory, not optional.

**Global Motion Tokens**

| Token              | Value                                | Usage                     |
|--------------------|--------------------------------------|---------------------------|
| `--dur-instant`    | `80ms`                               | Micro feedback            |
| `--dur-fast`       | `120ms`                              | Hover, focus              |
| `--dur-base`       | `200ms`                              | State change, open/close  |
| `--dur-slow`       | `320ms`                              | Layout shift, drag settle |
| `--ease-out`       | `cubic-bezier(0.2, 0, 0, 1)`         | Default                   |
| `--ease-spring`    | `cubic-bezier(0.34, 1.56, 0.64, 1)`  | Playful overshoot         |
| `--ease-snap`      | `cubic-bezier(0.4, 0, 1, 1)`         | Fast exit                 |

**Mandatory Interaction Animations**

1. **Button press**
   - Hover: shadow `4px → 2px`, translate `(2px, 2px)`, 120ms `--ease-out`.
   - Active: shadow `2px → 0`, translate `(4px, 4px)`, 80ms `--ease-out`.
   - Release: spring back to rest with `--ease-spring`, 200ms.
   - Optional "stamp" ripple: 1-frame scale `0.97 → 1` on click.

2. **Card hover**
   - Shadow `4px → 6px`, translate `(-2px, -2px)` (card lifts), 120ms.
   - Border color stays `--ink`; optional subtle accent top-stripe reveal.

3. **Card drag (dnd-kit)**
   - Grab: card scales `1 → 1.03`, shadow `4px → 8px`, cursor `grabbing`,
     120ms.
   - While dragging: slight rotation `-1.5deg` to `1.5deg` based on velocity
     (subtle, not gimmicky).
   - Drop target list: border becomes dashed `--accent`, background
     `--accent-soft`, 120ms.
   - Drop settle: card lands with `--ease-spring`, 320ms, shadow back to 4px.
   - Placeholder: dashed outline with 40% opacity, animated height transition.

4. **Checkbox / toggle**
   - Check: box fills `--success`, checkmark draws via SVG stroke-dashoffset
     in 160ms, tiny bounce `scale 1 → 1.15 → 1` with `--ease-spring`.
   - Uncheck: reverse in 120ms.

5. **Input focus**
   - Border remains 2px `--ink`; shadow grows `0 → 3px 3px 0 var(--ink)`.
   - Label slides up 2px, 120ms.
   - Error state: border `--danger`, shake keyframe 200ms (translateX
     ±3px, 3 cycles).

6. **Modal / drawer open**
   - Backdrop: opacity `0 → 1`, 160ms.
   - Panel: translateY `12px → 0` + scale `0.98 → 1`, 200ms `--ease-out`.
   - Close: reverse with `--ease-snap`, 120ms.

7. **Toast notification**
   - Enter: slide from bottom-right `translateX(120%) → 0`, 240ms
     `--ease-spring`.
   - Exit: slide out + fade, 160ms `--ease-snap`.
   - Auto-dismiss after 4s with a 2px progress bar shrinking.

8. **List reorder**
   - Dragged list column: tilt `0.5deg`, shadow `6px → 10px`.
   - Other lists shift with FLIP animation, 200ms `--ease-out`.

9. **Page / route transition**
   - Content fades + translateY `8px → 0`, 200ms `--ease-out`.
   - No full-page spinner; use skeletons instead.

10. **Loading skeletons**
    - Neobrutalist style: `--bg-muted` blocks with 2px `--ink` border.
    - Shimmer via translating diagonal stripe, 1.2s infinite linear.
    - Never use generic gray pulse.

11. **Notification bell**
    - Unread badge pops with `--ease-spring` when count increments.
    - Bell icon wiggles `±8deg` for 300ms on new notification.

12. **Command palette (⌘K)**
    - Opens with scale `0.96 → 1` + translateY `-8px → 0`, 160ms.
    - Result list items stagger in 20ms apart, max 5 items.

13. **Success feedback**
    - Task marked done: card flashes `--success-soft`, check icon stamps
      with `--ease-spring`, 240ms.
    - Save button: label swaps to "Saved ✓" for 1.2s then reverts.

14. **Error feedback**
    - Inline error text slides down 4px + fades in, 120ms.
    - Destructive confirm: button pulses `--danger` border once.

15. **Empty states**
    - Illustration (simple neobrutalist SVG) enters with slight rotate
      `-2deg → 0` + fade, 240ms.
    - CTA button below has idle micro-float (translateY ±1px, 2s infinite
      ease-in-out).

**Motion Rules**
- Never animate more than 2 properties simultaneously unless it is a
  drag/lift.
- Respect `prefers-reduced-motion`: disable all decorative motion, keep
  only opacity transitions.
- No animation longer than 320ms except infinite idle effects.
- No bounce on data tables or dense lists — keep motion for interactive
  surfaces only.

### 2.5 Signature Components

1. **Brutal Card** — 2px border, 4px hard shadow, 10px radius. Used for
   task cards, board tiles, stat widgets.
2. **Pressable Button** — every button has hover/active shadow shift and
   spring release.
3. **Status Pill** — pill-shaped badge with 2px border, solid fill by
   status color, uppercase label.
4. **Priority Stripe** — 2px left border on task cards colored by priority
   (low/medium/high/urgent). Signature visual, consistent everywhere.
5. **Command Palette** — ⌘K global search and actions, Linear-inspired.
6. **Brutal Toast** — bottom-right toast with 2px border, hard shadow,
   slide-in spring.
7. **Skeleton Block** — bordered shimmer block, never plain gray.

### 2.6 Design Restrictions

- No generic dashboard templates.
- No glassmorphism, no blur, no gradients.
- No dark mode in initial release.
- No random color combinations — use tokens only.
- No oversized cards or wasted whitespace.
- No inconsistent spacing.
- No animation without purpose.
- Never sacrifice usability for visual appearance.
- Every screen must feel like part of the same product.

## 3. Application Structure

Workspace
  └── Board
       └── List
            └── Card
                 ├── Members
                 ├── Labels
                 ├── Checklist
                 ├── Comments
                 ├── Attachments
                 ├── Due Date
                 └── Activity History

### Workspace
Users can create workspaces, edit details, invite/remove members, manage
roles, and switch between workspaces.

### Board
Users can create boards, edit details, archive boards, manage board
members, customize appearance, and create custom workflows.

### Lists
Users can create, rename, reorder, archive, and move lists between
positions.

Default workflow: Backlog → To Do → In Progress → In Review → Done.
Fully customizable.

### Cards / Tasks
Each card supports: title, description, priority, status, multiple
assignees, labels, due date, start date, checklist, comments, attachments,
activity history, and task dependencies.

Cards support drag-and-drop between lists with persistence.

## 4. Core Features

### 4.1 Authentication & Authorization
- Registration, login, logout, password reset, user profile.
- Workspace-based authorization and role-based permissions.
- Roles: Owner, Admin, Member, Viewer.
- Authorization enforced on backend, not only hidden in frontend.

### 4.2 Task Management
Full lifecycle: create, edit, delete, archive, assign, change priority,
change status, set deadlines, filter, search.

### 4.3 Collaboration
- Comments on tasks, member mentions.
- File attachments.
- Activity history.
- Notifications (in-app + real-time via Reverb).
- Real-time board updates.

### 4.4 Calendar
- Monthly and weekly views.
- Upcoming deadlines, overdue tasks.

### 4.5 Dashboard
- Total tasks, completed, in-progress, overdue.
- Upcoming deadlines.
- Member workload.
- Project activity feed.

### 4.6 Search
Global search across workspaces, boards, tasks, members.
Filters: status, priority, assignee, deadline.

### 4.7 Keyboard-First UX
- `⌘K` command palette: search, navigate, create.
- `C` create task (when board focused).
- `E` edit focused card.
- `Esc` close modal / cancel.
- `?` shortcut cheat sheet.
- Arrow keys navigate cards within a list.
- Document all shortcuts in a modal.

## 5. Advanced Features

### 5.1 Task Dependencies
Task B cannot be marked complete until Task A is complete.
Prevent circular dependencies.

### 5.2 Automation Engine
User-defined rules, e.g.:
- When a task moves to Done, record completion timestamp.
- When deadline passes, mark task overdue.
- When member is assigned, notify them.
- When task moves to In Review, notify reviewer.

### 5.3 Analytics
- Task completion rate, average completion time.
- Overdue task percentage.
- Member workload.
- Weekly productivity.
- Task distribution by status.

### 5.4 AI Integration (optional, post-core)
- AI task breakdown from project description.
- AI checklist generator from task description.
- AI discussion summary for long comment threads.
- AI project assistant (permission-scoped).
- AI risk detection for at-risk deadlines.

AI must respect workspace permissions and never expose cross-workspace data.

## 6. Database Architecture

Normalized relational schema. Suggested tables:
`users`, `workspaces`, `workspace_members`, `boards`, `board_members`,
`lists`, `cards`, `card_members`, `labels`, `card_labels`, `checklists`,
`checklist_items`, `comments`, `attachments`, `activities`,
`notifications`, `automations`, `card_dependencies`.

Requirements:
- Proper foreign keys, indexes, unique constraints.
- Correct relationship cardinality.
- Transactional operations where necessary.
- Soft deletes / archiving where appropriate.
- No redundant data, no unnecessary polymorphic relations.

## 7. Backend Architecture

- Controllers: HTTP handling.
- Form Requests: validation.
- Models: relationships & persistence.
- Policies: authorization.
- Services: business logic.
- Actions: focused operations.
- Events & Listeners: domain events.
- Jobs: async work.
- Notifications: user notifications.

No business logic in controllers. No abstractions without practical reason.
Follow Laravel conventions.

## 8. Frontend Architecture

- Reusable React components (JavaScript, not TypeScript).
- Layouts, Pages, Hooks, Services, Utils.
- Consistent component APIs.
- Minimal global state; prefer local + server state via Inertia.
- No duplicated business logic.
- Proper loading and error states.
- All motion tokens centralized in a single `motion.js` / CSS variable
  file — no inline magic numbers.

## 9. Security Requirements

- Validate all requests.
- Enforce authorization on every protected operation.
- Prevent cross-workspace access.
- Validate uploaded files; protect attachment access.
- CSRF protection.
- Prevent mass-assignment.
- Rate-limit sensitive endpoints.
- Never expose secrets in frontend.
- Sanitize user-generated content.

## 10. Testing Requirements

Prioritize tests for:
- Authentication.
- Workspace authorization.
- Board permissions.
- Task CRUD.
- Drag-and-drop persistence.
- Task assignment.
- Comments.
- Notifications.
- Task dependencies.
- Automation execution.

Frontend tests (Vitest) for critical interactive components:
- Pressable button states.
- Drag-and-drop logic.
- Command palette behavior.
- Form validation feedback.

A feature is not complete merely because its UI renders.

## 11. Development Workflow

**Phase 1 — Analysis:** inspect repo, deps, Laravel/PHP versions, existing
implementation. Never overwrite working code without understanding it.

**Phase 2 — Planning:** create PRD.md, ARCHITECTURE.md, DATABASE.md,
IMPLEMENTATION_PLAN.md, PROGRESS.md, DESIGN_TOKENS.md (extracted from §2).

**Phase 3 — Foundation:** config, auth, database, authorization, base
layouts, design system + motion primitives.

**Phase 4 — Core Features:** workspace, boards, lists, cards, task
management, keyboard shortcuts.

**Phase 5 — Collaboration:** comments, attachments, notifications,
activity logs, real-time updates.

**Phase 6 — Advanced Features:** calendar, analytics, automation,
optional AI.

**Phase 7 — QA:** backend tests, frontend tests, authorization checks,
responsive checks, DB verification, console error sweep, interaction
verification. Update PROGRESS.md after each milestone.

## 12. Agent Rules

1. Inspect before modifying.
2. Never assume existing code structure.
3. Never overwrite working features without understanding them.
4. Keep implementation modular and maintainable.
5. Avoid unnecessary dependencies.
6. Do not generate the entire app in one massive operation.
7. Work in small, verifiable milestones.
8. Test important features before marking complete.
9. Never fake functionality with static UI.
10. Never use mock data as a substitute for real backend.
11. Do not silently ignore errors.
12. Keep documentation updated.
13. Do not claim completion without verification.
14. Preserve existing user data.
15. Prioritize correctness over speed.
16. All animations must use tokens from §2.4 — no ad-hoc values.
17. New interactive components must include hover, active, and focus
    motion states.

## 13. Definition of Done

A feature is complete only when:
- Backend implementation exists.
- Frontend implementation exists.
- Validation works.
- Authorization works.
- Database persistence works.
- Loading and error states exist.
- Motion states (hover, active, focus, transition) exist and use tokens.
- Important interactions work.
- Relevant backend and frontend tests pass.
- No known critical regression introduced.

## 14. Final Objective

Build TASKFLOW as a polished, maintainable, production-oriented project
management SaaS with an unmistakable neobrutalist identity. The interface
should feel as fast as Linear, as approachable as Trello, as structured as
Notion — and as tactile and memorable as a well-designed physical object.
Motion is part of the product, not decoration.

Do not rush. Build a real product, not a collection of attractive screenshots.