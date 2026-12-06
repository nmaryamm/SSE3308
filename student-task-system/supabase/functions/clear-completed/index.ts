// clearCompleted: delete all of the caller's completed tasks (Settings -> Clear completed tasks).
// The filter uid = caller means it can never touch another student's tasks.
import { serve } from "../_shared/handler.ts";

serve(async ({ uid, admin }) => {
  const { data, error } = await admin
    .from("tasks")
    .delete()
    .eq("uid", uid)
    .eq("completed", true)
    .select("id");
  if (error) throw error;

  return { ok: true, deleted: data?.length ?? 0 };
});
