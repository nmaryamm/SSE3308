// Input validation used by every function. Anything invalid -> 400 "invalid-argument".
import { invalid } from "./handler.ts";

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
// Notes may contain line breaks (\n, \r) and tabs, but no other control characters.
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PRIORITIES = ["low", "medium", "high"] as const;
// Must match AVATAR_COLORS in src/utils/constants.js
export const AVATAR_COLORS = ["coral", "maroon", "blue", "purple", "orange", "green"];

type TextOptions = { required?: boolean; max: number; multiline?: boolean; label: string };

export function text(value: unknown, { required = false, max, multiline = false, label }: TextOptions): string {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string") throw invalid(`${label} must be text.`);
  const trimmed = value.trim();
  if (required && trimmed.length === 0) throw invalid(`${label} is required.`);
  if (trimmed.length > max) throw invalid(`${label} must be at most ${max} characters.`);
  if ((multiline ? CONTROL_CHARS_MULTILINE : CONTROL_CHARS).test(trimmed)) {
    throw invalid(`${label} contains invalid characters.`);
  }
  return trimmed;
}

// "YYYY-MM-DD", a real calendar date between 2000 and 2100, or null / "" for no due date.
export function dueDate(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw invalid("Due date must be in YYYY-MM-DD format.");
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const real = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!real) throw invalid("Due date is not a real calendar date.");
  if (y < 2000 || y > 2100) throw invalid("Due date must be between 2000 and 2100.");
  return value;
}

export function priority(value: unknown): string {
  if (value === undefined || value === null || value === "") return "medium";
  if (typeof value !== "string" || !PRIORITIES.includes(value as typeof PRIORITIES[number])) {
    throw invalid("Priority must be low, medium or high.");
  }
  return value;
}

export function taskId(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw invalid("Invalid task ID.");
  return value.toLowerCase();
}

// Only these fields are ever read from the request. uid, completed, id, created_at ... are ignored.
export function taskFields(body: Record<string, unknown>) {
  return {
    title: text(body.title, { required: true, max: 100, label: "Title" }),
    notes: text(body.notes, { max: 500, multiline: true, label: "Notes" }),
    subject: text(body.subject, { max: 40, label: "Subject" }),
    due_date: dueDate(body.dueDate),
    priority: priority(body.priority),
  };
}
