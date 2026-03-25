import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const medicalResourcesTable = pgTable("medical_resources", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").notNull(),
  resourceType: text("resource_type").notNull(),
  available: integer("available").notNull().default(0),
  total: integer("total").notNull().default(0),
  unit: text("unit").notNull().default("units"),
  criticalThreshold: integer("critical_threshold").notNull().default(10),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const insertMedicalResourceSchema = createInsertSchema(medicalResourcesTable).omit({ id: true });
export type InsertMedicalResource = z.infer<typeof insertMedicalResourceSchema>;
export type MedicalResource = typeof medicalResourcesTable.$inferSelect;
