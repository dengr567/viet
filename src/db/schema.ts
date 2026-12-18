import { pgTable, text, jsonb, bigint } from "drizzle-orm/pg-core";
import type { Home } from "../parser";
export const catalogue = pgTable("catalogue", {
  feed: text().primaryKey(),
  rows: jsonb().$type<Home[]>().notNull(),
  at: bigint({ mode: "number" }).notNull(),
});
