import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { zonesTable, zoneHistoryTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  GetZonesResponse,
  GetZoneParams,
  GetZoneHistoryParams,
  GetZoneHistoryQueryParams,
} from "@workspace/api-zod";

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

router.get("/zones", async (req, res) => {
  const zones = await db.select().from(zonesTable).orderBy(zonesTable.id);
  const formatted = zones.map((z) => ({
    ...z,
    riskLevel: computeRiskLevel(z.activeCases, z.population, z.spreadRate),
    lastUpdated: z.lastUpdated.toISOString(),
  }));
  const data = GetZonesResponse.parse({ zones: formatted });
  res.json(data);
});

router.get("/zones/:id", async (req, res) => {
  const params = GetZoneParams.parse(req.params);
  const [zone] = await db
    .select()
    .from(zonesTable)
    .where(eq(zonesTable.id, params.id));
  if (!zone) {
    res.status(404).json({ error: "Zone not found" });
    return;
  }
  res.json({
    ...zone,
    riskLevel: computeRiskLevel(zone.activeCases, zone.population, zone.spreadRate),
    lastUpdated: zone.lastUpdated.toISOString(),
  });
});

router.get("/zones/:id/history", async (req, res) => {
  const params = GetZoneHistoryParams.parse(req.params);
  const query = GetZoneHistoryQueryParams.parse(req.query);
  const days = query.days ?? 30;

  const history = await db
    .select()
    .from(zoneHistoryTable)
    .where(eq(zoneHistoryTable.zoneId, params.id))
    .orderBy(desc(zoneHistoryTable.recordedAt))
    .limit(days);

  const formatted = history.reverse().map((h) => ({
    date: h.recordedAt.toISOString(),
    activeCases: h.activeCases,
    newCases: h.newCases,
    recoveries: h.recoveries,
    deaths: h.deaths,
    spreadRate: h.spreadRate,
  }));

  res.json({ history: formatted });
});

router.get("/stats/summary", async (req, res) => {
  const zones = await db.select().from(zonesTable);
  const totalActiveCases = zones.reduce((s, z) => s + z.activeCases, 0);
  const totalNewCases = zones.reduce((s, z) => s + z.newCases, 0);
  const totalDeaths = zones.reduce((s, z) => s + z.deaths, 0);
  const totalRecoveries = zones.reduce((s, z) => s + z.recoveries, 0);
  const avgSpread = zones.reduce((s, z) => s + z.spreadRate, 0) / (zones.length || 1);

  const critical = zones.filter(
    (z) => computeRiskLevel(z.activeCases, z.population, z.spreadRate) === "critical"
  ).length;
  const high = zones.filter(
    (z) => computeRiskLevel(z.activeCases, z.population, z.spreadRate) === "high"
  ).length;

  res.json({
    totalActiveCases,
    totalNewCases,
    totalDeaths,
    totalRecoveries,
    criticalZones: critical,
    highRiskZones: high,
    averageSpreadRate: Math.round(avgSpread * 100) / 100,
    resourceUtilization: 0.72,
    totalZones: zones.length,
    diseaseType: zones[0]?.diseaseType ?? "Dengue",
  });
});

export default router;
