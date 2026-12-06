# StudySpace – Student Task Web App (Supabase edition)

SSE3308 Web Application Development assignment: a secure, serverless task manager built with **React** and **Supabase**. Students register, log in, and manage only their own tasks: add, mark complete or incomplete, and delete.

**Live site:** https://studyspace-223593.vercel.app

| Part | Technology |
|---|---|
| Frontend | React 19 + Vite (`src/`) |
| Authentication | Supabase Auth (email + password) |
| Database | Supabase Postgres (`tasks` and `profiles` tables) |
| Access control | Row Level Security (RLS) policies (`supabase/migrations/`) |
| Server logic | Supabase Edge Functions, Deno (`supabase/functions/`) |
| Real time | Supabase Realtime (`postgres_changes`) |
| Hosting | Vercel (or Netlify), static site |

## Features

The app has four pages: **Dashboard, Tasks, Profile and Settings**.

1. **Authentication:**
   - Sign in, create an account and log out with Supabase Auth.
   - "Forgot password" reset email and a show/hide password button.
   - Clear error messages (for example "Incorrect email or password").
2. **Dashboard (overview):**
   - Summary cards: total, to do (with late or due-today count), completed.
   - **Quick add** for new tasks.
   - **Due soon:** overdue tasks and anything due in the next 7 days.
   - **Task Statistic:** three rings for overall completion, this week's progress and overdue tasks.
   - **Subjects:** progress bar per subject (click one to see its tasks).
   - Search box in the top bar.
3. **Tasks (management):**
   - **All / To do / Completed** tabs. *To do* groups unfinished tasks under Overdue → Today → Tomorrow → This week → Later → No due date.
   - Filter by priority and subject, search titles, notes and subjects, and sort.
   - Add a task with a **due date** (Today / Tomorrow / Next week shortcuts), **priority**, **subject** and **note**.
   - **Done / Undo**, **Edit** (pop-up) and **Delete** (with confirmation).
4. **Profile:** edit your display name, student ID, programme and avatar colour, and see your progress.
5. **Settings:**
   - Appearance: light, dark or system theme.
   - Task preferences: default sort, default priority, default due date, show completed tasks, confirm before deleting. These are saved on the device.
   - Change password.
   - Clear completed tasks.
   - Log out.
6. **Edge Functions:** every change goes through `create-task`, `update-task`, `toggle-task`, `delete-task`, `clear-completed` or `save-profile`.
7. **Security:** inputs are validated, the UID comes from the verified login token, task ownership is checked, and Row Level Security protects reads and blocks direct writes.
8. **Responsive UI:**
   - Laptop and desktop: sidebar, with Task Statistic on the right.
   - Tablet: sidebar, with Task Statistic at the top.
   - Phone: app bar and a bottom menu (Dashboard, Tasks, **+ Add**, Profile, Settings).

   Pop-up messages confirm each action.

## How Auth, the database and Edge Functions work together

```
                 ┌────────────────────────────┐
  1. Register /  │       Supabase Auth        │
     log in ────▶│  issues a JWT access token │
                 │  (sub = user id = uid)     │
                 └─────────────┬──────────────┘
                               │ token sent automatically with every request
          ┌────────────────────┴─────────────────────┐
          ▼                                          ▼
 2. READ (real time)                        3. WRITE (add / toggle / delete)
 supabase.from('tasks').select()            supabase.functions.invoke('create-task' ...)
 + Realtime postgres_changes                         │
          │                                          ▼
          ▼                                ┌───────────────────────────────────┐
 ┌──────────────────────────┐              │ Edge Functions (supabase/functions)│
 │ Row Level Security       │              │ • Authorization token must exist   │
 │ select only if           │              │ • uid = auth.getUser(token).id     │
 │ auth.uid() = uid         │              │ • validate title / taskId ...      │
 │ no insert/update/delete  │              │ • check task.uid == caller uid     │
 │ policies → writes denied │              └─────────────────┬─────────────────┘
 └────────────┬─────────────┘                                │ service_role key
              └────────────────▶  Postgres  ◀────────────────┘
   tasks:    { id, uid, title, notes, subject, due_date, priority,
               completed, completed_at, created_at, updated_at }
   profiles: { id (= uid), display_name, student_id, programme, avatar_color }
```

1. **Authentication** proves who the student is. After login, supabase-js attaches the student's **JWT access token** to every database request and every Edge Function call. The browser never sends a uid of its own choosing.
2. **Database (reading):** the dashboard loads `tasks where uid = my uid` and subscribes to Realtime changes. **Row Level Security** only returns rows where `auth.uid() = uid`, so one student can never read another's tasks, even by changing the code or removing the `.eq('uid', …)` filter.
3. **Edge Functions (writing):** the browser is not allowed to write to the tables at all (no insert/update/delete policies, and the privileges are revoked). To change data it calls a function. The function:
   - rejects callers without a valid token (`401 unauthenticated`);
   - takes the uid from the **verified** token (`admin.auth.getUser(token)`);
   - validates the input;
   - for update, toggle and delete, loads the task and checks that its `uid` matches the caller, otherwise it answers "not found".

   Only then does it write to Postgres with the server-only `service_role` key.
4. Because the dashboard is subscribed to Realtime, Supabase pushes every change straight back to the page, so new, completed or deleted tasks appear **instantly**, even in another tab.

## Security measures

| Threat | Protection |
|---|---|
| Using the app without logging in | Functions return `401 unauthenticated`; RLS policies apply only `to authenticated` |
| Reading another student's tasks | RLS policy `using (auth.uid() = uid)` |
| Changing or deleting another student's task | `loadOwnTask()` compares the stored `uid` with the token's uid and answers `404 not-found` |
| Reading or changing another student's profile | RLS `auth.uid() = id` for reads; `save-profile` always writes the row `id = caller uid` |
| Faking the owner or status (`uid`, `completed` in the request) | Ignored; functions only read title, notes, subject, dueDate and priority. Toggle flips the stored value on the server |
| Writing directly to the database with the public anon key | No write policies + `revoke insert, update, delete … from anon, authenticated` |
| Leaking the admin key | `service_role` key exists only inside Edge Functions (set automatically by Supabase), never in the browser |
| Bad input | Validated in every function → `400 invalid-argument`: title 1–100 characters, notes ≤ 500, subject ≤ 40, real calendar date between 2000 and 2100, priority low/medium/high, task ID must be a UUID, no control characters. The table also has `check` constraints as a second layer |
| XSS in task titles | React escapes all text; titles are never rendered as HTML |

## Setup, step by step

### 1. Create the Supabase project
1. Go to <https://supabase.com> → **New project**. Pick a region close to you (e.g. *Southeast Asia (Singapore)*). Free plan is enough; no billing needed.
2. **Authentication → Sign In / Providers → Email**: make sure Email is enabled and turn **"Confirm email" OFF**.
   Supabase's built-in email service only delivers to your own team's addresses, so with it ON, demo accounts like `studenta@test.com` could never log in.
3. **Authentication → URL Configuration**: set **Site URL** to `http://localhost:5173` for now (change it to your live URL after deploying) and add both URLs to **Redirect URLs**. The password-reset email uses this.

### 2. Create the tables and security policies
Open **SQL Editor → New query**, paste the whole of
`supabase/migrations/20261128000000_init.sql`, and click **Run**.
Check **Table Editor**: `tasks` and `profiles` exist, both with "RLS enabled".
The file also grants the table privileges (logged-in users: read only; Edge Functions: full access), which newer Supabase projects do not add automatically.

### 3. Run the website locally
```bash
cd student-task-system
npm install
copy .env.example .env      # Windows (macOS/Linux: cp .env.example .env)
```
Fill in `.env` from **Project Settings → API Keys** (or the **Connect** button):
```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon or publishable key>
```
```bash
npm run dev                 # open http://localhost:5173
```
You can register and log in now, but adding tasks needs step 4.

### 4. Deploy the Edge Functions
```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase functions deploy --no-verify-jwt --use-api
```
This deploys all six functions in `supabase/functions/`. Check **Edge Functions** in the dashboard.
(`--no-verify-jwt` because each function verifies the token itself in `_shared/handler.ts`.
`--use-api` bundles on Supabase's servers so Docker is not needed.)

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the functions automatically; you do not set them.

### 5. Deploy the website (Vercel)
```bash
npm run build
npx vercel                      # first time: answer the prompts, framework = Vite
npx vercel env add VITE_SUPABASE_URL
npx vercel env add VITE_SUPABASE_ANON_KEY
npx vercel --prod
```
Custom name: Vercel → project → **Settings → Domains** → add `studyspace-223593.vercel.app`.
Then put the live URL into Supabase **Authentication → URL Configuration** (Site URL + Redirect URLs).
*(Netlify alternative: `npx netlify deploy --prod --dir=dist` after adding the same two env vars.)*

## Demonstration with two accounts

1. Open the live site in a normal window and register **Student A** (for example `studenta@test.com`).
2. Add tasks such as "Complete lab report" and "Deploy Edge Functions", then mark one as **Done**.
3. Open a **private / incognito window** and register **Student B**. The dashboard is empty: Student A's tasks are not visible.
4. Student B adds a task. Switch back to Student A: nothing changed, and B's task is not visible.
5. In Supabase **Table Editor → tasks**, show that both students' tasks are stored in the same `tasks` table, each with a different `uid`. The separation comes from the security checks, not from separate storage.
6. Show **Authentication → Policies** (the RLS select policies, and no insert/update/delete policies) and `supabase/functions/_shared/handler.ts` (the token check and `loadOwnTask`: `task.uid !== uid → not-found`), and explain the diagram above.

## Project structure

```
src/
  App.jsx                  chooses Login or the app from the auth state
  supabase.js              Supabase client + callFunction() helper for Edge Functions
  pages/Login.jsx          register, log in, forgot / reset password
  pages/Dashboard.jsx      app shell: sidebar, app bar, bottom menu, realtime, function calls
  pages/Home.jsx           Dashboard page (overview)
  pages/Tasks.jsx          Tasks page (tabs, filters, list)
  pages/Profile.jsx        Profile page
  pages/Settings.jsx       Settings page (preferences, password, data, log out)
  components/              TaskForm, TaskItem, TaskModal, TaskStats, Icon, Avatar, PriorityPicker, ThemeButton
  utils/                   dates, task sorting/grouping/statistics, settings, theme, constants
  App.css                  StudySpace theme (maroon + coral, light and dark)
public/                    app icons and manifest
supabase/
  migrations/…_init.sql    tables, RLS policies, revoked writes, profile trigger, realtime
  functions/_shared/       handler.ts (auth + ownership), validate.ts (input checks)
  functions/create-task    functions/update-task    functions/toggle-task
  functions/delete-task    functions/clear-completed functions/save-profile
  config.toml              Supabase CLI config (verify_jwt off, functions check tokens themselves)
```

## Firebase → Supabase mapping

| Firebase version | Supabase version |
|---|---|
| Firebase Authentication | Supabase Auth |
| Firestore `tasks` / `users` collections | Postgres `tasks` / `profiles` tables |
| `firestore.rules` | RLS policies in the SQL migration |
| `onSnapshot()` | `select()` + Realtime `postgres_changes` |
| Callable Cloud Functions (`httpsCallable`) | Edge Functions (`supabase.functions.invoke`) |
| `request.auth.uid` | `admin.auth.getUser(token)` → `user.id` |
| Admin SDK | `service_role` key inside the function |
| `HttpsError('not-found')` | HTTP 404 `{ error: { code: 'not-found' } }` |
| Blaze plan required | Free plan is enough |
| Firebase Hosting | Vercel / Netlify |
