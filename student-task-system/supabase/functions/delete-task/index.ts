// deleteTask: delete the caller's own task.
import { loadOwnTask, serve } from "../_shared/handler.ts";
import { taskId } from "../_shared/validate.ts";

serve(async ({ uid, admin, body }) => {
  const id = taskId(body.taskId);
  await loadOwnTask(admin, id, uid); // ownership check: someone else's task -> not-found

  const { error } = await admin.from("tasks").delete().eq("id", id).eq("uid", uid);
  if (error) throw error;

  return { ok: true, taskId: id };
});
