import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { branchs } from "./branch";

export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  branch_id: integer("branch_id").references(() => branchs.id, { onDelete: "set null" }),
  description: text("description").notNull().default(""),
});
