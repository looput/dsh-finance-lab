import { pgTable, uuid, text, timestamp, jsonb } from "drizzle-orm/pg-core";
export const reports = pgTable("reports", {
  id: uuid().defaultRandom().primaryKey(),
  owner: text().notNull(),
  created: timestamp().defaultNow().notNull(),
  body: jsonb().notNull(),
});
