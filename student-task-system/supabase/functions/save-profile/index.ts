// saveProfile: save display name, student ID, programme and avatar colour.
// Always writes profiles/{uid of the caller}; an id in the request is ignored.
import { invalid, serve } from "../_shared/handler.ts";
import { AVATAR_COLORS, text } from "../_shared/validate.ts";

serve(async ({ uid, admin, body }) => {
  const display_name = text(body.displayName, { required: true, max: 50, label: "Display name" });
  const student_id = text(body.studentId, { max: 20, label: "Student ID" });
  const programme = text(body.programme, { max: 80, label: "Programme" });

  if (student_id && !/^[A-Za-z0-9-]+$/.test(student_id)) {
    throw invalid("Student ID may only contain letters, digits and dashes.");
  }

  const avatar_color = typeof body.avatarColor === "string" ? body.avatarColor.toLowerCase() : "";
  if (!AVATAR_COLORS.includes(avatar_color)) throw invalid("Please choose one of the avatar colours.");

  const { data: profile, error } = await admin
    .from("profiles")
    .upsert({ id: uid, display_name, student_id, programme, avatar_color, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;

  return { profile };
});
