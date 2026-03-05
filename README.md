# 🏠 HouseKeeper — Household Task Tracker

A **mobile-first web application** for managing household tasks, tracking housekeeper progress, scheduling work, and keeping shared notes. Designed to be simple and intuitive for all ages.

The app uses a **Next.js** frontend backed by a **SQLite database** (via `better-sqlite3`). All data is persisted server-side and survives restarts.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Login screen** | Tap your name to sign in; admin requires a 4-digit PIN |
| **Task Management** | Create, edit and delete tasks with title, description, category, priority and due date |
| **Status Tracking** | Four statuses: Pending → In Progress → Done (+ Overdue detection) |
| **Drag-and-drop reorder** | Long-press and drag tasks to rearrange them in the list view |
| **Recurring Tasks** | Set tasks to repeat daily, weekly or monthly |
| **Calendar View** | Monthly calendar with coloured dot indicators; tap a day to see its tasks |
| **Notes** | Personal notes with search, edit and delete |
| **Activity Feed** | Timestamped log of all task actions and comments |
| **Role-based Accounts** | Sign in as one account at a time; use **Sign out** to change user. Server enforces task edits for admin/assignees and note edits for owner/admin |
| **Emoji Reactions** | React to tasks and comments with 👍 ❤️ 🔥 👏 😂 😮 |
| **Threaded Comments** | Add comments to any task; comments support reactions too |
| **Browser Notifications** | Overdue and due-today tasks trigger browser push notifications (polls every 5 min) |
| **Export** | Download all tasks as **JSON** or **CSV** from the ⋮ menu in the header |
| **Import Tasks (Admin)** | Upload a JSON file (array of tasks or exported backup format) to create/update tasks |
| **Account Management (Admin)** | Admins can add, edit, delete accounts and set/reset PINs |
| **Dark Mode** | Toggle between light and dark themes |
| **Tags & Filters** | Tag tasks and filter by status, category, priority or free-text search |

Data is stored in **`housekeeping.db`** (SQLite) in the project root, created automatically on first run.

---

## 👥 Default Users

| Name | Role | Login | PIN |
|---|---|---|---|
| 👑 Alex (Admin) | admin | tap name | **1234** |
| 🧹 Maria | housekeeper | tap name | *(none)* |
| 🌟 Sam | housekeeper | tap name | *(none)* |
| 🏠 Jordan | family | tap name | *(none)* |

> To change the admin PIN, edit the `hashPin('1234')` call in [`src/lib/db.ts`](src/lib/db.ts) and delete `housekeeping.db` so it is recreated.

---

## 🚀 Quick Start (for everyone)

### Signing in

1. Open the app at **http://localhost:3000**
2. Tap your name on the login screen
3. If prompted for a PIN, enter it and tap **Sign In**

### First time only — welcome guide

- A short walkthrough appears; tap **Next** to go through the tips or **Skip** to dismiss it

### Adding a task

1. Tap **✅ My Tasks** in the bottom navigation bar
2. Tap the green **+** button (bottom-right corner)
3. Fill in the task name and any other details
4. Tap **Save Task**

### Marking a task as done

- On the task card tap **✅ Done** in the status row

### Writing a note

1. Tap **📝 Notes** in the bottom navigation
2. Tap **+ Write a New Note**
3. Enter a title and your note, then tap **Save Note**

### Checking the schedule

- Tap **📅 Calendar** to see the current month
- Days with tasks are shown with coloured dots
- Tap any day to see that day's tasks listed below the calendar

### Exporting data

- Tap **⋮** in the top-right corner
- Choose **Export as JSON** or **Export as CSV** — the file downloads immediately

### Importing tasks (admin)

- Tap **⋮** in the top-right corner
- Choose **Import tasks (JSON)**
- Select a valid JSON file (either exported backup JSON or a plain array of tasks)

### Managing accounts (admin)

- Tap **⋮** in the top-right corner
- Tap **Manage accounts**
- Add users, edit existing users, set/clear PINs, or delete accounts (except your own)

### Signing out

- Tap **⋮** → **Sign out**

---

## 🛠️ Development Setup

### Requirements

- Node.js 18 or newer
- npm 9 or newer

### Session security

Set a session signing secret in `.env.local`:

```bash
SESSION_SECRET=replace-with-a-long-random-string
```

> Use a strong unique value in production. If unset, the app falls back to a dev-only default.

### Install and run

```bash
# Install dependencies
npm install

# Start the development server (hot-reloads on file changes)
npm run dev
```

Open **http://localhost:3000** in your browser.

> **First run:** `housekeeping.db` is created automatically in the project root and seeded with 4 sample users, 4 tasks, comments and notes.
> To **reset all data**, stop the server and delete `housekeeping.db` — it will be recreated fresh on next start.

### LAN access (from other devices)

To access the app from phones/tablets/other computers on your local network:

```bash
# Start the server bound to all interfaces
npm run dev -- --hostname 0.0.0.0
```

Then open **http://YOUR_IP:3000** in a browser on another device.

> Find your IP with `ip addr show` (look for `inet` under `eth0` or similar, e.g. `172.25.156.231`).

### Useful commands

```bash
npm run dev     # Development server with hot reload
npm run build   # Production build
npm run start   # Run the production build locally
npm run start:lan # Run production server for LAN access
npm run serve:lan # Build + run production for LAN access
npm run wsl:auto-start # Start app in background (single instance)
npm run wsl:auto-stop  # Stop background app
npm run lint    # Check for code style issues
```

---

## 📱 LAN Access (share with devices on the same Wi-Fi)

To let other phones or tablets on the same network access the app:

```bash
# Development (allows LAN access)
npm run dev -- --hostname 0.0.0.0

# Or production
npm run build && npm run start -- --hostname 0.0.0.0
```

Then open **http://YOUR-COMPUTER-IP:3000** on another device.  
Find your IP by running: `ip addr show` (Linux/Mac) or `ipconfig` (Windows).

## 🪟 Windows + WSL2: start automatically when you open WSL

If you want the app to be up every time you open WSL, use the helper scripts in `scripts/`.

### 1) One-time setup

```bash
chmod +x scripts/wsl-auto-start.sh scripts/wsl-auto-stop.sh
npm install
npm run build
```

### 2) Start in background for this WSL session

```bash
npm run wsl:auto-start
```

Server runs on `0.0.0.0:3000`, writes logs to `.logs/housekeeping.log`, and avoids duplicate starts.

### 3) Auto-start whenever you open WSL terminal

Add this to the bottom of your `~/.bashrc` inside WSL:

```bash
if [[ -d "$HOME/projects/housekeeping" ]]; then
  (cd "$HOME/projects/housekeeping" && npm run wsl:auto-start >/dev/null 2>&1)
fi
```

Then run `source ~/.bashrc` once.

### 4) Access from phone/tablet on same Wi-Fi

Use your **Windows host IP**:

```powershell
ipconfig
```

Open `http://<WINDOWS_HOST_IP>:3000` on the other device.

If needed, allow inbound TCP `3000` in Windows Firewall for **Private** networks only.

### 5) Stop app

```bash
npm run wsl:auto-stop
```

---

## 💸 Free deployment options (SQLite unchanged)

Because this app uses local `better-sqlite3` storage, free serverless hosts are usually not suitable for persistent data.

- **Best free option:** run on your own Windows+WSL machine on home LAN (this setup).
- **Possible free option:** a free-tier VPS (when available) where you run Node + persistent disk.
- **Not recommended without DB changes:** Vercel/Netlify-style serverless deployment for this current SQLite setup.

---

## 🐳 Docker (optional)

Create a `Dockerfile` in the project root:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

Then build and run:

```bash
docker build -t housekeeper .
docker run -p 3000:3000 housekeeper
```

> Note: Enable `output: 'standalone'` in `next.config.ts` for the Docker build to work.

---

## 🗂️ Project Structure

```
src/
  app/
    layout.tsx              ← Root HTML layout (font, metadata, viewport)
    page.tsx                ← Main entry — login gate + view orchestrator
    globals.css             ← Global styles and custom CSS classes
    api/
      auth/users/           ← GET (list users) + POST (login / verify PIN)
      data/                 ← GET all entities in one request
      tasks/                ← CRUD + reactions + reorder
      comments/             ← POST new comment + reactions
      notes/                ← CRUD notes
      activity/             ← POST activity item
      export/               ← GET ?format=json|csv
  components/
    Login.tsx               ← Login screen (user picker + PIN entry)
    Header.tsx              ← Sticky top bar (dark mode, export, sign out)
    BottomNav.tsx           ← 5-tab mobile navigation bar
    Dashboard.tsx           ← Home view (stats, today's tasks, activity)
    TaskBoard.tsx           ← Tasks list/board with drag-and-drop + filters
    TaskCard.tsx            ← Task card (reactions, comments, status)
    TaskModal.tsx           ← Create / edit task form (bottom sheet)
    ScheduleView.tsx        ← Monthly calendar with task list
    NotesView.tsx           ← Searchable notes with create/edit/delete
    ActivityFeed.tsx        ← Timestamped activity log (grouped by date)
    Badges.tsx              ← PriorityBadge, StatusBadge, CategoryBadge
    Welcome.tsx             ← First-run onboarding walkthrough
  contexts/
    AppContext.tsx          ← Global state (useReducer + API sync)
  hooks/
    useNotifications.ts    ← Browser notification polling (every 5 min)
  lib/
    db.ts                   ← SQLite setup, schema, seed data, row mappers
    auth.ts                 ← PIN hash helper + verify function
  types/
    index.ts                ← TypeScript types (Task, User, Note, etc.)
housekeeping.db             ← SQLite database (auto-created on first run)
```

---

## 🔭 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 16 | React framework (App Router, API routes) |
| React | 19 | UI components |
| TypeScript | 5 | Type safety |
| Tailwind CSS | 4 | Utility-first styling |
| better-sqlite3 | — | Embedded SQLite database (server-side) |

---

## 🗺️ Roadmap

- [x] SQLite backend with full REST API
- [x] User login with optional PIN (admin protected)
- [x] Browser push notifications for overdue / due-today tasks
- [x] Export tasks to JSON and CSV
- [x] Drag-and-drop task reordering
- [ ] Photo attachments on tasks
- [ ] Real-time sync over LAN (WebSocket)
- [ ] Analytics / weekly report view

---

## 📄 Licence

MIT
