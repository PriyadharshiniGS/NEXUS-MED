import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const simulationStateTable = pgTable("simulation_state", {
  id: serial("id").primaryKey(),
  currentStep: integer("current_step").notNull().default(0),
  diseaseType: text("disease_type").notNull().default("Dengue"),
  startDate: timestamp("start_date").notNull().defaultNow(),
  currentDate: timestamp("current_date").notNull().defaultNow(),
  isRunning: boolean("is_running").notNull().default(false),
  totalCases: integer("total_cases").notNull().default(0),
  totalDeaths: integer("total_deaths").notNull().default(0),
  totalRecoveries: integer("total_recoveries").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSimulationStateSchema = createInsertSchema(simulationStateTable).omit({ id: true });
export type InsertSimulationState = z.infer<typeof insertSimulationStateSchema>;
export type SimulationState = typeof simulationStateTable.$inferSelect;
