import { useState } from "react";
import { useGetZones, useGetZoneHistory } from "@workspace/api-client-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { format } from "date-fns";

export default function History() {
  const { data: zonesData } = useGetZones();
  const [selectedZone, setSelectedZone] = useState<string>("");

  // Only fetch history if a zone is selected
  const { data: historyData, isLoading } = useGetZoneHistory(
    parseInt(selectedZone, 10), 
    { days: 30 },
    { query: { enabled: !!selectedZone } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Spread History</h1>
          <p className="text-muted-foreground">30-day historical trend analysis</p>
        </div>
        <select 
          value={selectedZone}
          onChange={(e) => setSelectedZone(e.target.value)}
          className="w-full sm:w-64 bg-card border border-border text-foreground px-4 py-2.5 rounded-xl focus:outline-none focus:border-primary"
        >
          <option value="" disabled>Select a zone to view...</option>
          {zonesData?.zones.map(z => (
            <option key={z.id} value={z.id}>{z.name}</option>
          ))}
        </select>
      </div>

      {selectedZone ? (
        <div className="space-y-6">
          {isLoading ? (
            <div className="h-[400px] glass-panel rounded-3xl flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : historyData && historyData.history.length > 0 ? (
            <>
              {/* Cases Chart */}
              <div className="glass-panel p-6 rounded-3xl h-[400px] flex flex-col">
                <h3 className="text-lg font-display font-semibold mb-6">Active vs New Cases</h3>
                <div className="flex-1 w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={historyData.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(180 100% 45%)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(180 100% 45%)" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(345 85% 55%)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(345 85% 55%)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(215 35% 15%)" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="hsl(215 20% 65%)" 
                        fontSize={12}
                        tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                        minTickGap={30}
                      />
                      <YAxis stroke="hsl(215 20% 65%)" fontSize={12} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'hsl(215 40% 9%)', borderColor: 'hsl(215 35% 15%)', borderRadius: '0.75rem' }}
                        labelFormatter={(val) => format(new Date(val), 'MMM dd, yyyy')}
                      />
                      <Area type="monotone" dataKey="activeCases" name="Active Cases" stroke="hsl(180 100% 45%)" strokeWidth={2} fillOpacity={1} fill="url(#colorActive)" />
                      <Area type="monotone" dataKey="newCases" name="New Cases" stroke="hsl(345 85% 55%)" strokeWidth={2} fillOpacity={1} fill="url(#colorNew)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Rates Chart */}
              <div className="glass-panel p-6 rounded-3xl h-[300px] flex flex-col">
                <h3 className="text-lg font-display font-semibold mb-6">Spread Rate (R-value)</h3>
                <div className="flex-1 w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={historyData.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(215 35% 15%)" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="hsl(215 20% 65%)" 
                        fontSize={12}
                        tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                        minTickGap={30}
                      />
                      <YAxis stroke="hsl(215 20% 65%)" fontSize={12} domain={['dataMin - 0.2', 'dataMax + 0.2']} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'hsl(215 40% 9%)', borderColor: 'hsl(215 35% 15%)', borderRadius: '0.75rem' }}
                        labelFormatter={(val) => format(new Date(val), 'MMM dd, yyyy')}
                      />
                      {/* Critical threshold line at R=1.0 */}
                      <Line type="monotone" dataKey={() => 1.0} stroke="hsl(345 85% 55%)" strokeWidth={1} strokeDasharray="5 5" dot={false} activeDot={false} name="Critical Threshold" />
                      <Line type="monotone" dataKey="spreadRate" name="Spread Rate" stroke="hsl(45 95% 50%)" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: "hsl(45 95% 50%)" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground border border-border/50 bg-secondary/20 rounded-3xl">
              No historical data available for this zone.
            </div>
          )}
        </div>
      ) : (
        <div className="h-64 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border/50 rounded-3xl">
          Select a zone from the dropdown to view its history.
        </div>
      )}
    </div>
  );
}
