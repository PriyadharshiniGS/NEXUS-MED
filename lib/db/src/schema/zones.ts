import { pgTable, serial, text, integer, real, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const riskLevelEnum = pgEnum("risk_level", ["critical", "high", "medium", "low"]);

export const zonesTable = pgTable("zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  district: text("district").notNull(),
  population: integer("population").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  activeCases: integer("active_cases").notNull().default(0),
  newCases: integer("new_cases").notNull().default(0),
  recoveries: integer("recoveries").notNull().default(0),
  deaths: integer("deaths").notNull().default(0),
  riskLevel: riskLevelEnum("risk_level").notNull().default("low"),
  spreadRate: real("spread_rate").notNull().default(0),
  diseaseType: text("disease_type").notNull().default("Dengue"),
  populationDensity: real("population_density").notNull().default(0),
  healthcareCapacity: integer("healthcare_capacity").notNull().default(100),
  vaccinationRate: real("vaccination_rate").notNull().default(0),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const insertZoneSchema = createInsertSchema(zonesTable).omit({ id: true });
export type InsertZone = z.infer<typeof insertZoneSchema>;
export type Zone = typeof zonesTable.$inferSelect;
