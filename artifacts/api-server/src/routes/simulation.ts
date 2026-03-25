import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  zonesTable,
  zoneHistoryTable,
  simulationStateTable,
  medicalResourcesTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function computeRiskLevel(
  activeCases: number,
  population: number,
  spreadRate: number
): "critical" | "high" | "medium" | "low" {
  const prevalence = activeCases / population;
  if (prevalence > 0.05 || spreadRate > 2.0) return "critical";
  if (prevalence > 0.02 || spreadRate > 1.5) return "high";
  if (prevalence > 0.005 || spreadRate > 1.0) return "medium";
  return "low";
}

function seir(zone: {
  activeCases: number;
  population: number;
  spreadRate: number;
  vaccinationRate: number;
  healthcareCapacity: number;
}) {
  const { activeCases, population, spreadRate, vaccinationRate, healthcareCapacity } = zone;
  const susceptible = population - activeCases;
  const effectiveSpread = spreadRate * (1 - vaccinationRate * 0.7);
  const capacityFactor = Math.min(1.0, healthcareCapacity / Math.max(activeCases, 1));

  const newExposed = Math.floor((effectiveSpread * activeCases * susceptible) / population);
  const newInfected = Math.floor(newExposed * 0.7);
  const newRecoveries = Math.floor(activeCases * 0.08 * capacityFactor);
  const newDeaths = Math.floor(activeCases * 0.005 * (1 - capacityFactor * 0.5));

  const spreadChange = effectiveSpread > 1.0 ? -0.02 + Math.random() * 0.05 : 0.01 + Math.random() * 0.03;
  const newSpreadRate = Math.max(0.5, Math.min(3.5, spreadRate + spreadChange));

  return {
    newCases: Math.max(0, newInfected),
    newRecoveries: Math.max(0, newRecoveries),
    newDeaths: Math.max(0, newDeaths),
    newSpreadRate: Math.round(newSpreadRate * 100) / 100,
  };
}

router.get("/simulation/status", async (req, res) => {
  let [state] = await db.select().from(simulationStateTable).limit(1);
  if (!state) {
    const [inserted] = await db
      .insert(simulationStateTable)
      .values({
        currentStep: 0,
        diseaseType: "Dengue",
        startDate: new Date(),
        currentDate: new Date(),
        isRunning: false,
        totalCases: 0,
        totalDeaths: 0,
        totalRecoveries: 0,
      })
      .returning();
    state = inserted;
  }
  res.json({
    currentStep: state.currentStep,
    diseaseType: state.diseaseType,
    startDate: state.startDate.toISOString(),
    currentDate: state.currentDate.toISOString(),
    totalCases: state.totalCases,
    totalDeaths: state.totalDeaths,
    totalRecoveries: state.totalRecoveries,
    isRunning: state.isRunning,
  });
});

router.post("/simulation/advance", async (req, res) => {
  const zones = await db.select().from(zonesTable);
  const [state] = await db.select().from(simulationStateTable).limit(1);

  const historyInserts = [];
  let stepTotalCases = 0;
  let stepDeaths = 0;
  let stepRecoveries = 0;

  for (const zone of zones) {
    historyInserts.push({
      zoneId: zone.id,
      activeCases: zone.activeCases,
      newCases: zone.newCases,
      recoveries: zone.recoveries,
      deaths: zone.deaths,
      spreadRate: zone.spreadRate,
    });

    const result = seir(zone);
    const newActive = Math.max(
      0,
      zone.activeCases + result.newCases - result.newRecoveries - result.newDeaths
    );
    const newRisk = computeRiskLevel(newActive, zone.population, result.newSpreadRate);

    await db
      .update(zonesTable)
      .set({
        activeCases: newActive,
        newCases: result.newCases,
        recoveries: zone.recoveries + result.newRecoveries,
        deaths: zone.deaths + result.newDeaths,
        spreadRate: result.newSpreadRate,
        riskLevel: newRisk,
        lastUpdated: new Date(),
      })
      .where(eq(zonesTable.id, zone.id));

    stepTotalCases += result.newCases;
    stepDeaths += result.newDeaths;
    stepRecoveries += result.newRecoveries;
  }

  if (historyInserts.length > 0) {
    await db.insert(zoneHistoryTable).values(historyInserts);
  }

  const newStep = (state?.currentStep ?? 0) + 1;
  const newDate = new Date(state?.currentDate ?? new Date());
  newDate.setDate(newDate.getDate() + 1);

  if (state) {
    await db
      .update(simulationStateTable)
      .set({
        currentStep: newStep,
        currentDate: newDate,
        totalCases: (state.totalCases ?? 0) + stepTotalCases,
        totalDeaths: (state.totalDeaths ?? 0) + stepDeaths,
        totalRecoveries: (state.totalRecoveries ?? 0) + stepRecoveries,
      })
      .where(eq(simulationStateTable.id, state.id));
  }

  const updatedZones = await db.select().from(zonesTable);
  const formatted = updatedZones.map((z) => ({
    ...z,
    riskLevel: computeRiskLevel(z.activeCases, z.population, z.spreadRate),
    lastUpdated: z.lastUpdated.toISOString(),
  }));

  res.json({
    zones: formatted,
    step: newStep,
    timestamp: newDate.toISOString(),
  });
});

router.post("/simulation/reset", async (req, res) => {
  const INITIAL_ZONES = [
    { id: 1, activeCases: 120, newCases: 15, recoveries: 45, deaths: 2, spreadRate: 1.8 },
    { id: 2, activeCases: 340, newCases: 42, recoveries: 90, deaths: 5, spreadRate: 2.3 },
    { id: 3, activeCases: 85, newCases: 10, recoveries: 30, deaths: 1, spreadRate: 1.2 },
    { id: 4, activeCases: 210, newCases: 28, recoveries: 72, deaths: 3, spreadRate: 1.9 },
    { id: 5, activeCases: 55, newCases: 7, recoveries: 25, deaths: 0, spreadRate: 0.9 },
    { id: 6, activeCases: 480, newCases: 61, recoveries: 130, deaths: 8, spreadRate: 2.7 },
    { id: 7, activeCases: 175, newCases: 22, recoveries: 60, deaths: 2, spreadRate: 1.6 },
    { id: 8, activeCases: 30, newCases: 4, recoveries: 12, deaths: 0, spreadRate: 0.7 },
    { id: 9, activeCases: 295, newCases: 37, recoveries: 85, deaths: 4, spreadRate: 2.1 },
    { id: 10, activeCases: 145, newCases: 18, recoveries: 52, deaths: 2, spreadRate: 1.4 },
    { id: 11, activeCases: 65, newCases: 8, recoveries: 28, deaths: 1, spreadRate: 1.0 },
    { id: 12, activeCases: 390, newCases: 49, recoveries: 108, deaths: 6, spreadRate: 2.4 },
  ];

  for (const z of INITIAL_ZONES) {
    const risk = computeRiskLevel(z.activeCases, 100000, z.spreadRate);
    await db
      .update(zonesTable)
      .set({
        activeCases: z.activeCases,
        newCases: z.newCases,
        recoveries: z.recoveries,
        deaths: z.deaths,
        spreadRate: z.spreadRate,
        riskLevel: risk,
        lastUpdated: new Date(),
      })
      .where(eq(zonesTable.id, z.id));
  }

  await db
    .update(simulationStateTable)
    .set({
      currentStep: 0,
      currentDate: new Date(),
      startDate: new Date(),
      totalCases: 2390,
      totalDeaths: 34,
      totalRecoveries: 737,
      isRunning: false,
    });

  res.json({ message: "Simulation reset to initial state", step: 0 });
});

export default router;
