// createTask: add a new task for the logged-in student.
import { serve } from "../_shared/handler.ts";
import { taskFields } from "../_shared/validate.ts";

serve(async ({ uid, admin, body }) => {
  const fields = taskFields(body);

  const { data: task, error } = await admin
    .from("tasks")
    .insert({ ...fields, uid, completed: false }) // owner ALWAYS comes from the token
    .select()
    .single();
  if (error) throw error;

  return { task };
});
