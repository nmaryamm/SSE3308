import {
  sqliteTable,
  integer,
  text
} from "drizzle-orm/sqlite-core";

export const students = sqliteTable("students", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  // Exercise 2: new course column
  course: text("course").notNull().default("")
});
