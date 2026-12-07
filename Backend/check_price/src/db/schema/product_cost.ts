import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { branchs } from "./branch";

export const productCosts = sqliteTable("product_costs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  branch_id: integer("branch_id").notNull().references(() => branchs.id),
  product_name: text("product_name").notNull(),
  cost: real("cost").notNull(),
  creation: text("creation").notNull(),
}, table => [index("product_costs_branch_idx").on(table.branch_id)]);
