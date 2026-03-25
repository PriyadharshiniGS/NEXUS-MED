import { useState } from "react";
import { useGetZones } from "@workspace/api-client-react";
import { getRiskColor, getRiskColorHex, formatNumber } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Users, Activity, ExternalLink, X } from "lucide-react";
import { Link } from "wouter";

export default function CityMap() {
  const { data, isLoading } = useGetZones({
    query: { refetchInterval: 10000 }
  });
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);

  if (isLoading && !data) {
    return <div className="h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const selectedZone = data?.zones.find(z => z.id === selectedZoneId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Tactical Grid</h1>
          <p className="text-muted-foreground">Live geographical spread monitoring</p>
        </div>
        <div className="flex gap-4 text-sm">
          {['Critical', 'High', 'Medium', 'Low'].map(level => (
            <div key={level} className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-2`} style={{ backgroundColor: getRiskColorHex(level) }} />
              <span className="text-muted-foreground">{level}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative glass-panel p-8 rounded-3xl min-h-[600px] overflow-hidden">
        {/* Grid Map Representation */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 h-full relative z-10">
          {data?.zones.map((zone, i) => {
            const riskColor = getRiskColorHex(zone.riskLevel);
            const isSelected = selectedZoneId === zone.id;
            
            return (
              <motion.div
                key={zone.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedZoneId(zone.id)}
                className={`
                  relative cursor-pointer rounded-2xl p-5 border-2 transition-all duration-300
                  ${isSelected ? 'border-primary shadow-lg shadow-primary/20 scale-105 z-20 bg-card' : 'border-border/50 bg-secondary/30 hover:border-muted hover:bg-secondary/50'}
                `}
              >
                <div className="absolute top-4 right-4 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: riskColor }}></span>
                  <span className="relative inline-flex rounded-full h-3 w-3" style={{ backgroundColor: riskColor }}></span>
                </div>
                
                <h3 className="font-display font-semibold text-lg mb-1">{zone.name}</h3>
                <p className="text-xs text-muted-foreground mb-4">{zone.district}</p>
                
                <div className="space-y-2 font-mono text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cases:</span>
                    <span className="text-foreground">{formatNumber(zone.activeCases)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Spread:</span>
                    <span className="text-foreground">{zone.spreadRate.toFixed(2)}</span>
                  </div>
                </div>
                
                {/* Background glow based on risk */}
                <div 
                  className="absolute inset-0 rounded-2xl opacity-10 blur-xl pointer-events-none transition-opacity duration-1000"
                  style={{ backgroundColor: riskColor }}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Selected Zone Overlay Panel */}
        <AnimatePresence>
          {selectedZone && (
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 right-0 bottom-0 w-full sm:w-96 bg-card/95 backdrop-blur-xl border-l border-border z-30 shadow-2xl p-6 flex flex-col"
            >
              <button 
                onClick={() => setSelectedZoneId(null)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-8 mt-2">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 border ${getRiskColor(selectedZone.riskLevel)}`}>
                  {selectedZone.riskLevel} Risk
                </span>
                <h2 className="text-3xl font-display font-bold mb-2">{selectedZone.name}</h2>
                <p className="text-muted-foreground flex items-center">
                  <MapPin className="w-4 h-4 mr-1" /> {selectedZone.district}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-secondary/50 p-4 rounded-xl border border-border/50">
                  <Activity className="w-5 h-5 text-primary mb-2" />
                  <p className="text-xs text-muted-foreground mb-1">Active Cases</p>
                  <p className="text-xl font-mono text-foreground">{formatNumber(selectedZone.activeCases)}</p>
                </div>
                <div className="bg-secondary/50 p-4 rounded-xl border border-border/50">
                  <Users className="w-5 h-5 text-primary mb-2" />
                  <p className="text-xs text-muted-foreground mb-1">Population</p>
                  <p className="text-xl font-mono text-foreground">{formatNumber(selectedZone.population)}</p>
                </div>
              </div>

              <div className="space-y-4 flex-1">
                <div className="flex justify-between text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">New Cases (24h)</span>
                  <span className="text-risk-critical font-mono">+{formatNumber(selectedZone.newCases)}</span>
                </div>
                <div className="flex justify-between text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Spread Rate</span>
                  <span className="text-foreground font-mono">{selectedZone.spreadRate.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Healthcare Cap.</span>
                  <span className="text-foreground font-mono">{selectedZone.healthcareCapacity}%</span>
                </div>
              </div>

              <div className="mt-auto space-y-3">
                <Link 
                  href={`/explainer?zoneId=${selectedZone.id}`}
                  className="w-full flex items-center justify-center py-3 rounded-xl bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
                >
                  Run AI Analysis
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Link>
                <Link 
                  href={`/history?zoneId=${selectedZone.id}`}
                  className="w-full flex items-center justify-center py-3 rounded-xl bg-secondary text-foreground font-semibold hover:bg-secondary/80 border border-border transition-all"
                >
                  View History
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
