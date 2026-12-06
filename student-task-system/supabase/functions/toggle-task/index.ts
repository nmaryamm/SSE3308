// toggleTask: mark the caller's own task complete / incomplete.
// The new status is decided on the server (flip of the stored value);
// a "completed" value sent by the browser is ignored.
import { loadOwnTask, serve } from "../_shared/handler.ts";
import { taskId } from "../_shared/validate.ts";

serve(async ({ uid, admin, body }) => {
  const id = taskId(body.taskId);
  const current = await loadOwnTask(admin, id, uid); // ownership check

  const completed = !current.completed;
  const now = new Date().toISOString();

  const { data: task, error } = await admin
    .from("tasks")
    .update({ completed, completed_at: completed ? now : null, updated_at: now })
    .eq("id", id)
    .eq("uid", uid)
    .select()
    .single();
  if (error) throw error;

  return { task };
});
