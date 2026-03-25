import { pgTable, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const zoneHistoryTable = pgTable("zone_history", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").notNull(),
  activeCases: integer("active_cases").notNull().default(0),
  newCases: integer("new_cases").notNull().default(0),
  recoveries: integer("recoveries").notNull().default(0),
  deaths: integer("deaths").notNull().default(0),
  spreadRate: real("spread_rate").notNull().default(0),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertZoneHistorySchema = createInsertSchema(zoneHistoryTable).omit({ id: true });
export type InsertZoneHistory = z.infer<typeof insertZoneHistorySchema>;
export type ZoneHistory = typeof zoneHistoryTable.$inferSelect;
