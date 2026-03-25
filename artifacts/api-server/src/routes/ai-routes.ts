import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { zonesTable, medicalResourcesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AiAllocateBody, AiExplainBody } from "@workspace/api-zod";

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

router.post("/ai/allocate", async (req, res) => {
  const body = AiAllocateBody.parse(req.body);
  const zones = await db.select().from(zonesTable).orderBy(zonesTable.id);
  const resources = await db.select().from(medicalResourcesTable);

  const zonesWithRisk = zones.map((z) => ({
    ...z,
    riskLevel: computeRiskLevel(z.activeCases, z.population, z.spreadRate),
  }));

  const targetZones = body.targetZoneIds?.length
    ? zonesWithRisk.filter((z) => body.targetZoneIds!.includes(z.id))
    : zonesWithRisk;

  const zonesSummary = targetZones.map((z) => ({
    id: z.id,
    name: z.name,
    activeCases: z.activeCases,
    newCases: z.newCases,
    riskLevel: z.riskLevel,
    spreadRate: z.spreadRate,
    population: z.population,
    vaccinationRate: z.vaccinationRate,
    healthcareCapacity: z.healthcareCapacity,
    resources: resources
      .filter((r) => r.zoneId === z.id)
      .map((r) => ({
        type: r.resourceType,
        available: r.available,
        total: r.total,
        criticalThreshold: r.criticalThreshold,
      })),
  }));

  const prompt = `You are an AI medical resource allocation expert for ${body.diseaseType} outbreak management.

Analyze the following city zones and their medical resources, then provide specific allocation recommendations:

ZONE DATA:
${JSON.stringify(zonesSummary, null, 2)}

Provide a JSON response with these exact fields:
{
  "recommendations": [
    {
      "zoneId": <number>,
      "zoneName": "<string>",
      "riskLevel": "<critical|high|medium|low>",
      "resourceType": "<ICU Beds|Ventilators|PPE Kits|Medicines|Oxygen Cylinders|Ambulances>",
      "currentAmount": <number>,
      "recommendedAmount": <number>,
      "priority": "<urgent|high|medium|low>",
      "reason": "<specific reason for this allocation>"
    }
  ],
  "summary": "<2-3 sentence overall situation summary>",
  "totalResourcesNeeded": <number>,
  "criticalZones": ["<zone name>"],
  "modelConfidence": <0.0-1.0>
}

Focus on zones with critical/high risk first. Consider spread rate, active cases, vaccination rate, and current resource deficits. Provide 6-10 recommendations.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 2048,
    messages: [
      { role: "system", content: "You are a medical resource AI. Always respond with valid JSON only." },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content);

  res.json({
    recommendations: parsed.recommendations ?? [],
    summary: parsed.summary ?? "Analysis complete.",
    totalResourcesNeeded: parsed.totalResourcesNeeded ?? 0,
    criticalZones: parsed.criticalZones ?? [],
    modelConfidence: parsed.modelConfidence ?? 0.85,
    generatedAt: new Date().toISOString(),
  });
});

router.post("/ai/explain", async (req, res) => {
  const body = AiExplainBody.parse(req.body);
  const [zone] = await db
    .select()
    .from(zonesTable)
    .where(eq(zonesTable.id, body.zoneId));

  if (!zone) {
    res.status(404).json({ error: "Zone not found" });
    return;
  }

  const resources = await db
    .select()
    .from(medicalResourcesTable)
    .where(eq(medicalResourcesTable.zoneId, body.zoneId));

  const riskLevel = computeRiskLevel(zone.activeCases, zone.population, zone.spreadRate);
  const prevalence = (zone.activeCases / zone.population) * 100;
  const resourceUtilization = resources.length > 0
    ? resources.reduce((s, r) => s + (r.total - r.available) / r.total, 0) / resources.length
    : 0;

  const prompt = `You are an Explainable AI (XAI) system for disease outbreak analysis. Analyze this zone and explain the risk assessment factors clearly.

ZONE: ${zone.name} (District: ${zone.district})
- Population: ${zone.population.toLocaleString()}
- Active Cases: ${zone.activeCases} (${prevalence.toFixed(2)}% prevalence)
- New Cases Today: ${zone.newCases}
- Deaths: ${zone.deaths}
- Recoveries: ${zone.recoveries}
- Spread Rate (R0): ${zone.spreadRate}
- Vaccination Rate: ${(zone.vaccinationRate * 100).toFixed(1)}%
- Healthcare Capacity: ${zone.healthcareCapacity}
- Population Density: ${zone.populationDensity}/km²
- Resource Utilization: ${(resourceUtilization * 100).toFixed(1)}%
- Disease: ${zone.diseaseType}
- Current Risk Level: ${riskLevel}

Provide a JSON response:
{
  "riskScore": <0.0-10.0>,
  "riskLevel": "${riskLevel}",
  "factors": [
    {
      "factor": "<factor name>",
      "value": "<current value as string>",
      "impact": "<high|medium|low>",
      "direction": "<increases_risk|decreases_risk|neutral>",
      "weight": <0.0-1.0, sum should be approx 1.0>,
      "explanation": "<clear 1-2 sentence explanation>"
    }
  ],
  "narrative": "<3-4 sentence plain language explanation of overall risk>",
  "recommendations": ["<specific action 1>", "<specific action 2>", "<specific action 3>"],
  "confidence": <0.0-1.0>
}

Include 5-7 factors. Be specific and data-driven. Use plain language accessible to non-experts.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 1500,
    messages: [
      { role: "system", content: "You are an Explainable AI system. Always respond with valid JSON only." },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content);

  res.json({
    zoneId: body.zoneId,
    zoneName: zone.name,
    riskScore: parsed.riskScore ?? 5.0,
    riskLevel: parsed.riskLevel ?? riskLevel,
    factors: parsed.factors ?? [],
    narrative: parsed.narrative ?? "Analysis unavailable.",
    recommendations: parsed.recommendations ?? [],
    confidence: parsed.confidence ?? 0.8,
  });
});

export default router;
