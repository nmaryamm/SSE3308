// Shared wrapper for every Edge Function (the Supabase version of onCall()).
//  1. Answers the browser's CORS pre-flight request.
//  2. Rejects callers who are not logged in        -> 401 "unauthenticated"
//  3. Takes the uid from the VERIFIED login token  (never from the request body)
//  4. Gives the handler an admin client (service_role) that can write to the database.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const invalid = (message: string) => new HttpError(400, "invalid-argument", message);
export const notFound = (message = "Task not found.") => new HttpError(404, "not-found", message);

export type Context = {
  uid: string;
  admin: SupabaseClient;
  body: Record<string, unknown>;
};

function json(status: number, data: unknown) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function serve(handler: (ctx: Context) => Promise<unknown>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

    try {
      if (req.method !== "POST") throw new HttpError(405, "method-not-allowed", "Use POST.");

      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        { auth: { persistSession: false, autoRefreshToken: false } },
      );

      // --- Authentication check -------------------------------------------
      const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
      if (!token) throw new HttpError(401, "unauthenticated", "Please log in first.");

      const { data, error } = await admin.auth.getUser(token); // verifies the token with Supabase Auth
      if (error || !data?.user) throw new HttpError(401, "unauthenticated", "Please log in first.");
      const uid = data.user.id; // <-- the ONLY source of the caller's identity

      // --- Body must be a JSON object -------------------------------------
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        throw invalid("Request body must be JSON.");
      }
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw invalid("Request body must be a JSON object.");
      }

      const result = await handler({ uid, admin, body: body as Record<string, unknown> });
      return json(200, result ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) {
        return json(err.status, { error: { code: err.code, message: err.message } });
      }
      console.error(err);
      return json(500, { error: { code: "internal", message: "Something went wrong. Please try again." } });
    }
  });
}

// Loads a task and checks that the caller owns it.
// Someone else's task is reported as "not found" so its existence is not revealed.
export async function loadOwnTask(admin: SupabaseClient, taskId: string, uid: string) {
  const { data: task, error } = await admin.from("tasks").select("*").eq("id", taskId).maybeSingle();
  if (error) throw error;
  if (!task || task.uid !== uid) throw notFound();
  return task;
}
