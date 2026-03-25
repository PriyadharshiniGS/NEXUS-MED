import { db } from "@workspace/db";
import {
  zonesTable,
  medicalResourcesTable,
  zoneHistoryTable,
  simulationStateTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const CITY_ZONES = [
  {
    name: "Downtown Core",
    district: "Central",
    population: 185000,
    latitude: 28.6139,
    longitude: 77.209,
    activeCases: 340,
    newCases: 42,
    recoveries: 90,
    deaths: 5,
    spreadRate: 2.3,
    diseaseType: "Dengue",
    populationDensity: 28500,
    healthcareCapacity: 450,
    vaccinationRate: 0.72,
  },
  {
    name: "North Suburbs",
    district: "North",
    population: 142000,
    latitude: 28.68,
    longitude: 77.209,
    activeCases: 120,
    newCases: 15,
    recoveries: 45,
    deaths: 2,
    spreadRate: 1.8,
    diseaseType: "Dengue",
    populationDensity: 12000,
    healthcareCapacity: 280,
    vaccinationRate: 0.65,
  },
  {
    name: "East Industrial",
    district: "East",
    population: 98000,
    latitude: 28.6139,
    longitude: 77.28,
    activeCases: 210,
    newCases: 28,
    recoveries: 72,
    deaths: 3,
    spreadRate: 1.9,
    diseaseType: "Dengue",
    populationDensity: 18900,
    healthcareCapacity: 180,
    vaccinationRate: 0.48,
  },
  {
    name: "West Residential",
    district: "West",
    population: 167000,
    latitude: 28.6139,
    longitude: 77.14,
    activeCases: 85,
    newCases: 10,
    recoveries: 30,
    deaths: 1,
    spreadRate: 1.2,
    diseaseType: "Dengue",
    populationDensity: 9800,
    healthcareCapacity: 320,
    vaccinationRate: 0.78,
  },
  {
    name: "South Market",
    district: "South",
    population: 221000,
    latitude: 28.55,
    longitude: 77.209,
    activeCases: 480,
    newCases: 61,
    recoveries: 130,
    deaths: 8,
    spreadRate: 2.7,
    diseaseType: "Dengue",
    populationDensity: 34200,
    healthcareCapacity: 380,
    vaccinationRate: 0.41,
  },
  {
    name: "Tech Hub",
    district: "Southeast",
    population: 78000,
    latitude: 28.57,
    longitude: 77.27,
    activeCases: 55,
    newCases: 7,
    recoveries: 25,
    deaths: 0,
    spreadRate: 0.9,
    diseaseType: "Dengue",
    populationDensity: 7200,
    healthcareCapacity: 250,
    vaccinationRate: 0.85,
  },
  {
    name: "Old City Quarter",
    district: "Central-East",
    population: 134000,
    latitude: 28.65,
    longitude: 77.24,
    activeCases: 295,
    newCases: 37,
    recoveries: 85,
    deaths: 4,
    spreadRate: 2.1,
    diseaseType: "Dengue",
    populationDensity: 42000,
    healthcareCapacity: 160,
    vaccinationRate: 0.38,
  },
  {
    name: "University District",
    district: "North-West",
    population: 62000,
    latitude: 28.69,
    longitude: 77.17,
    activeCases: 30,
    newCases: 4,
    recoveries: 12,
    deaths: 0,
    spreadRate: 0.7,
    diseaseType: "Dengue",
    populationDensity: 5500,
    healthcareCapacity: 120,
    vaccinationRate: 0.91,
  },
  {
    name: "Harbor Zone",
    district: "South-West",
    population: 89000,
    latitude: 28.53,
    longitude: 77.16,
    activeCases: 175,
    newCases: 22,
    recoveries: 60,
    deaths: 2,
    spreadRate: 1.6,
    diseaseType: "Dengue",
    populationDensity: 14300,
    healthcareCapacity: 200,
    vaccinationRate: 0.56,
  },
  {
    name: "Greenfield Estates",
    district: "North-East",
    population: 54000,
    latitude: 28.72,
    longitude: 77.25,
    activeCases: 65,
    newCases: 8,
    recoveries: 28,
    deaths: 1,
    spreadRate: 1.0,
    diseaseType: "Dengue",
    populationDensity: 4200,
    healthcareCapacity: 140,
    vaccinationRate: 0.74,
  },
  {
    name: "River Crossing",
    district: "Central-West",
    population: 112000,
    latitude: 28.62,
    longitude: 77.18,
    activeCases: 145,
    newCases: 18,
    recoveries: 52,
    deaths: 2,
    spreadRate: 1.4,
    diseaseType: "Dengue",
    populationDensity: 16800,
    healthcareCapacity: 240,
    vaccinationRate: 0.62,
  },
  {
    name: "Slum Quarters",
    district: "South-East",
    population: 198000,
    latitude: 28.56,
    longitude: 77.26,
    activeCases: 390,
    newCases: 49,
    recoveries: 108,
    deaths: 6,
    spreadRate: 2.4,
    diseaseType: "Dengue",
    populationDensity: 52000,
    healthcareCapacity: 90,
    vaccinationRate: 0.28,
  },
];

const RESOURCE_TYPES = [
  { type: "ICU Beds", unit: "beds", criticalThreshold: 5 },
  { type: "Ventilators", unit: "units", criticalThreshold: 3 },
  { type: "PPE Kits", unit: "kits", criticalThreshold: 50 },
  { type: "Medicines", unit: "doses", criticalThreshold: 500 },
  { type: "Oxygen Cylinders", unit: "cylinders", criticalThreshold: 20 },
  { type: "Ambulances", unit: "vehicles", criticalThreshold: 2 },
];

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

function generateResources(zoneId: number, riskLevel: string, healthcareCapacity: number) {
  const capacityFactor = healthcareCapacity / 400;
  const riskMultiplier = riskLevel === "critical" ? 0.4 : riskLevel === "high" ? 0.55 : riskLevel === "medium" ? 0.7 : 0.85;

  return RESOURCE_TYPES.map((rt) => {
    let total: number;
    let availableRatio: number;

    switch (rt.type) {
      case "ICU Beds":
        total = Math.floor(capacityFactor * 40 + Math.random() * 10);
        availableRatio = riskMultiplier + Math.random() * 0.1;
        break;
      case "Ventilators":
        total = Math.floor(capacityFactor * 20 + Math.random() * 5);
        availableRatio = riskMultiplier + Math.random() * 0.15;
        break;
      case "PPE Kits":
        total = Math.floor(capacityFactor * 1500 + Math.random() * 300);
        availableRatio = riskMultiplier + Math.random() * 0.1;
        break;
      case "Medicines":
        total = Math.floor(capacityFactor * 8000 + Math.random() * 2000);
        availableRatio = riskMultiplier + Math.random() * 0.15;
        break;
      case "Oxygen Cylinders":
        total = Math.floor(capacityFactor * 150 + Math.random() * 50);
        availableRatio = riskMultiplier + Math.random() * 0.1;
        break;
      case "Ambulances":
        total = Math.floor(capacityFactor * 10 + Math.random() * 4);
        availableRatio = riskMultiplier + Math.random() * 0.2;
        break;
      default:
        total = 100;
        availableRatio = 0.7;
    }

    const available = Math.max(rt.criticalThreshold - 1, Math.floor(total * Math.min(availableRatio, 0.95)));
    return {
      zoneId,
      resourceType: rt.type,
      total: Math.max(total, rt.criticalThreshold * 2),
      available,
      unit: rt.unit,
      criticalThreshold: rt.criticalThreshold,
    };
  });
}

async function generateHistory(zoneId: number, activeCases: number, spreadRate: number) {
  const history = [];
  let cases = Math.floor(activeCases * 0.3);
  let rate = Math.max(0.5, spreadRate - 0.8);

  for (let i = 29; i >= 0; i--) {
    const newCases = Math.floor(cases * (rate - 1) * 0.1 + Math.random() * 8);
    const recoveries = Math.floor(cases * 0.05);
    const deaths = Math.floor(cases * 0.002);
    cases = Math.max(0, cases + newCases - recoveries - deaths);
    rate = Math.min(3.0, rate + 0.03 + Math.random() * 0.04);

    const date = new Date();
    date.setDate(date.getDate() - i);

    history.push({
      zoneId,
      activeCases: cases,
      newCases: Math.max(0, newCases),
      recoveries,
      deaths,
      spreadRate: Math.round(rate * 100) / 100,
      recordedAt: date,
    });
  }
  return history;
}

async function seed() {
  console.log("🌱 Starting database seed...");

  console.log("  Clearing existing data...");
  await db.delete(zoneHistoryTable);
  await db.delete(medicalResourcesTable);
  await db.delete(zonesTable);
  await db.delete(simulationStateTable);

  console.log("  Inserting zones...");
  for (const zone of CITY_ZONES) {
    const riskLevel = computeRiskLevel(zone.activeCases, zone.population, zone.spreadRate);
    const [inserted] = await db
      .insert(zonesTable)
      .values({ ...zone, riskLevel })
      .returning();

    console.log(`    ✓ Zone: ${zone.name} (${riskLevel} risk)`);

    console.log(`    → Inserting resources for ${zone.name}...`);
    const resources = generateResources(inserted.id, riskLevel, zone.healthcareCapacity);
    await db.insert(medicalResourcesTable).values(resources);

    console.log(`    → Inserting 30-day history for ${zone.name}...`);
    const history = await generateHistory(inserted.id, zone.activeCases, zone.spreadRate);
    await db.insert(zoneHistoryTable).values(history);
  }

  const totalCases = CITY_ZONES.reduce((s, z) => s + z.activeCases, 0);
  const totalDeaths = CITY_ZONES.reduce((s, z) => s + z.deaths, 0);
  const totalRecoveries = CITY_ZONES.reduce((s, z) => s + z.recoveries, 0);

  console.log("  Inserting simulation state...");
  await db.insert(simulationStateTable).values({
    currentStep: 0,
    diseaseType: "Dengue",
    startDate: new Date(),
    currentDate: new Date(),
    isRunning: false,
    totalCases,
    totalDeaths,
    totalRecoveries,
  });

  console.log(`
✅ Seed complete!
   - ${CITY_ZONES.length} city zones
   - ${CITY_ZONES.length * RESOURCE_TYPES.length} resource records
   - ${CITY_ZONES.length * 30} history records
   - 1 simulation state
   - Total active cases: ${totalCases}
   - Total deaths: ${totalDeaths}
  `);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
