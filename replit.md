# Disease Spread & Medical Resource AI Tracker

## Overview

A full-stack AI-powered tool that monitors the spread of diseases (Dengue/COVID-19) across city zones and dynamically allocates medical resources using AI. Features Explainable AI (XAI) to justify allocation decisions.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifact: `disease-tracker`)
- **Backend**: Express 5 (artifact: `api-server`)
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI GPT-5.2 via Replit AI Integrations
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Charts**: Recharts
- **UI**: Tailwind CSS + shadcn/ui components

## Features

1. **Dashboard** - Overview stats (active cases, critical zones, recoveries, fatalities), city zones overview, resource stress gauge
2. **City Map** - SVG city map with 12 zones color-coded by risk (critical/high/medium/low), clickable zones with details
3. **Resources** - Medical inventory (ICU Beds, Ventilators, PPE, Medicines, O2, Ambulances) per zone with utilization bars
4. **AI Allocation** - GPT-5.2-powered resource allocation recommendations with priority badges and reasoning
5. **AI Explainer (XAI)** - Explainable AI showing factor analysis, weights, risk narrative, confidence scores
6. **Disease History** - 30-day spread trends per zone with Recharts line charts
7. **Simulation** - SEIR-model disease spread simulation with "Advance 1 Day" and "Reset" controls

## Structure

```text
artifacts/
  disease-tracker/     # React + Vite frontend (previewPath: /)
  api-server/          # Express 5 API server
lib/
  api-spec/            # OpenAPI spec + Orval codegen config
  api-client-react/    # Generated React Query hooks
  api-zod/             # Generated Zod schemas
  db/                  # Drizzle ORM schema + DB connection
  integrations-openai-ai-server/  # OpenAI AI integration
scripts/
  src/seed.ts          # Database seeder (12 zones, 30-day history)
```

## Database Schema

- `zones` - 12 city zones with disease metrics (cases, deaths, spread rate, risk level)
- `medical_resources` - 6 resource types per zone (72 records)
- `zone_history` - Daily disease progression (360 records, 30 days per zone)
- `simulation_state` - SEIR model state and step counter

## Synthetic Dataset

12 city zones representing different urban demographics:
- Downtown Core, North Suburbs, East Industrial, West Residential, South Market, Tech Hub, Old City Quarter, University District, Harbor Zone, Greenfield Estates, River Crossing, Slum Quarters

6 resource types: ICU Beds, Ventilators, PPE Kits, Medicines, Oxygen Cylinders, Ambulances

## AI Integration

Uses OpenAI GPT-5.2 via Replit AI Integrations (no user API key required):
- `POST /api/ai/allocate` - Resource allocation with priority rankings and reasoning
- `POST /api/ai/explain` - XAI factor analysis (spread rate, population density, vaccination rate, healthcare capacity, resource utilization)

## API Routes

All under `/api`:
- `GET /api/zones` - All zones
- `GET /api/zones/:id` - Single zone
- `GET /api/zones/:id/history?days=30` - Zone case history
- `GET /api/resources` - All medical resources
- `POST /api/resources` - Update resource quantity
- `POST /api/ai/allocate` - AI allocation recommendations
- `POST /api/ai/explain` - XAI analysis for zone
- `POST /api/simulation/advance` - Advance SEIR simulation one day
- `POST /api/simulation/reset` - Reset to initial state
- `GET /api/simulation/status` - Current simulation status
- `GET /api/stats/summary` - Overall statistics

## Seeding

```bash
pnpm --filter @workspace/scripts run seed
```

## Development

```bash
# Run API server
pnpm --filter @workspace/api-server run dev

# Run frontend
pnpm --filter @workspace/disease-tracker run dev

# Codegen (after OpenAPI spec changes)
pnpm --filter @workspace/api-spec run codegen

# Push DB schema
pnpm --filter @workspace/db run push
```
