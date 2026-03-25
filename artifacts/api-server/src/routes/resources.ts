import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { medicalResourcesTable, zonesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { UpdateResourceBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/resources", async (req, res) => {
  const resources = await db.select().from(medicalResourcesTable).orderBy(medicalResourcesTable.zoneId);
  const zones = await db.select({ id: zonesTable.id, name: zonesTable.name }).from(zonesTable);
  const zoneMap = new Map(zones.map((z) => [z.id, z.name]));

  const formatted = resources.map((r) => ({
    id: r.id,
    zoneId: r.zoneId,
    zoneName: zoneMap.get(r.zoneId) ?? "Unknown",
    resourceType: r.resourceType,
    available: r.available,
    total: r.total,
    unit: r.unit,
    criticalThreshold: r.criticalThreshold,
    lastUpdated: r.lastUpdated.toISOString(),
  }));

  res.json({ resources: formatted });
});

router.post("/resources", async (req, res) => {
  const body = UpdateResourceBody.parse(req.body);
  const [updated] = await db
    .update(medicalResourcesTable)
    .set({ available: body.available, lastUpdated: new Date() })
    .where(eq(medicalResourcesTable.id, body.resourceId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  const zones = await db.select({ id: zonesTable.id, name: zonesTable.name }).from(zonesTable);
  const zoneMap = new Map(zones.map((z) => [z.id, z.name]));

  res.json({
    id: updated.id,
    zoneId: updated.zoneId,
    zoneName: zoneMap.get(updated.zoneId) ?? "Unknown",
    resourceType: updated.resourceType,
    available: updated.available,
    total: updated.total,
    unit: updated.unit,
    criticalThreshold: updated.criticalThreshold,
    lastUpdated: updated.lastUpdated.toISOString(),
  });
});

export default router;
