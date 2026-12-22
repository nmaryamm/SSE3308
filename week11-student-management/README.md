# Week 11 – Student Management System

SSE3308 Web Application Development – Week 11 Lab

A simple full-stack app built with **React + Vite**, **Cloudflare Workers**, **Cloudflare D1 (SQLite)** and **Drizzle ORM**.

**Live demo:** https://student-api.nurismamaryam02.workers.dev

## Features

- List, add and delete students (CRD)
- Exercise 2: `course` column added to the SQL table, Drizzle schema and React form
- Exercise 3: `PUT` endpoint in the Worker and an Edit button in React

## Project structure

```
week11-student-management/
├── backend/                 Cloudflare Worker (API)
│   ├── src/index.js         GET / POST / PUT / DELETE handlers using Drizzle
│   ├── src/schema.js        Drizzle schema for the students table
│   └── wrangler.jsonc       Worker config, D1 binding (DB) and static assets
└── frontend/                React + Vite app
    ├── src/App.jsx          UI and fetch() calls to /api/students
    └── vite.config.js       Dev proxy: /api -> http://localhost:8787
```

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/students` | Retrieve all students |
| POST | `/api/students` | Add a student (`{ name, email, course }`) |
| PUT | `/api/students?id=1` | Update student with ID 1 |
| DELETE | `/api/students?id=1` | Delete student with ID 1 |

## Run locally

```bash
# 1. Install
cd backend && npm install
cd ../frontend && npm install

# 2. Create the local table (once)
cd ../backend
npx wrangler d1 execute student-db --local --command "CREATE TABLE students (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, course TEXT NOT NULL DEFAULT '');"

# 3. Build the frontend once (the Worker serves frontend/dist)
npm --prefix ../frontend run build

# 4. Start both servers (two terminals)
cd backend  && npx wrangler dev     # http://localhost:8787
cd frontend && npm run dev          # http://localhost:5173
```

## Deploy

```bash
cd backend
npx wrangler d1 execute student-db --remote --command "CREATE TABLE IF NOT EXISTS students (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, course TEXT NOT NULL DEFAULT '');"
npm --prefix ../frontend run build   # build the React app
npx wrangler deploy                 # deploy the Worker (API + React page)
```

## Data flow (Exercise 4)

1. Clicking **Add Student** submits the form; `addStudent()` calls `event.preventDefault()`.
2. `fetch()` sends a `POST` to `/api/students` with the name, email and course as JSON.
3. In development the Vite proxy forwards `/api` to the Worker; in production the same Worker serves both the page and the API.
4. The Worker's `fetch()` handler sees the `POST`, reads the JSON and validates it (400 if a field is missing).
5. `drizzle(env.DB)` creates a Drizzle client from the D1 binding configured in `wrangler.jsonc`.
6. `db.insert(students).values({...})` is turned into an SQL `INSERT` by Drizzle and executed on D1, which stores the row.
7. The Worker responds `201 Student added`; React clears the form and calls `loadStudents()` (a `GET`) to re-render the list.

> Note: this is a teaching prototype. There is no authentication, so anyone with the link can add, edit or delete records.
