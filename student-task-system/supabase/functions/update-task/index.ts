// updateTask: edit title, notes, subject, due date and priority of the caller's own task.
import { loadOwnTask, serve } from "../_shared/handler.ts";
import { taskFields, taskId } from "../_shared/validate.ts";

serve(async ({ uid, admin, body }) => {
  const id = taskId(body.taskId);
  const fields = taskFields(body);

  await loadOwnTask(admin, id, uid); // ownership check: task.uid !== uid -> not-found

  const { data: task, error } = await admin
    .from("tasks")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("uid", uid)
    .select()
    .single();
  if (error) throw error;

  return { task };
});
