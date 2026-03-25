import { useState } from "react";
import { useGetZones, useAiExplain } from "@workspace/api-client-react";
import { Cpu, CheckCircle2, XCircle, MinusCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getRiskColorHex } from "@/lib/utils";

export default function AiExplainer() {
  const [selectedZone, setSelectedZone] = useState<string>("");
  const { data: zonesData } = useGetZones();
  const explainMutation = useAiExplain();

  const handleAnalyze = () => {
    if (!selectedZone) return;
    explainMutation.mutate({
      data: { zoneId: parseInt(selectedZone, 10) }
    });
  };

  const getImpactIcon = (direction: string) => {
    if (direction === 'increases_risk') return <XCircle className="w-4 h-4 text-risk-critical ml-2" />;
    if (direction === 'decreases_risk') return <CheckCircle2 className="w-4 h-4 text-risk-low ml-2" />;
    return <MinusCircle className="w-4 h-4 text-muted-foreground ml-2" />;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">Explainable AI Analysis</h1>
          <p className="text-muted-foreground text-sm">Understand the factors driving risk predictions</p>
        </div>
        <div className="flex w-full sm:w-auto gap-3">
          <select 
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="flex-1 sm:w-64 bg-card border border-border text-foreground px-4 py-2.5 rounded-xl focus:outline-none focus:border-primary"
          >
            <option value="" disabled>Select a zone to analyze...</option>
            {zonesData?.zones.map(z => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
          <button 
            onClick={handleAnalyze}
            disabled={!selectedZone || explainMutation.isPending}
            className="px-6 py-2.5 bg-secondary text-foreground font-medium rounded-xl hover:bg-primary hover:text-primary-foreground border border-border transition-colors disabled:opacity-50 flex items-center"
          >
            {explainMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4 mr-2" />}
            Analyze
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {explainMutation.isSuccess && explainMutation.data && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Risk Score Gauge & Narrative */}
            <div className="lg:col-span-4 space-y-6">
              <div className="glass-panel p-8 rounded-3xl flex flex-col items-center text-center">
                <div className="relative w-48 h-48 mb-6">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle className="text-secondary stroke-current" strokeWidth="6" cx="50" cy="50" r="45" fill="transparent" />
                    <circle
                      className="stroke-current transition-all duration-1500 ease-out"
                      style={{ color: getRiskColorHex(explainMutation.data.riskLevel) }}
                      strokeWidth="6" strokeLinecap="round" cx="50" cy="50" r="45" fill="transparent"
                      strokeDasharray="282.7"
                      strokeDashoffset={282.7 - (282.7 * explainMutation.data.riskScore) / 100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl font-display font-bold text-foreground">
                      {explainMutation.data.riskScore}
                    </span>
                    <span className="text-sm font-medium uppercase tracking-widest mt-1" style={{ color: getRiskColorHex(explainMutation.data.riskLevel) }}>
                      {explainMutation.data.riskLevel}
                    </span>
                  </div>
                </div>
                
                <p className="text-foreground leading-relaxed text-sm bg-secondary/30 p-4 rounded-xl border border-border/50">
                  {explainMutation.data.narrative}
                </p>
              </div>

              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">Actionable Insights</h3>
                <ul className="space-y-3">
                  {explainMutation.data.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 mr-3 flex-shrink-0 box-glow" />
                      <span className="text-foreground/90">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Factors Breakdown */}
            <div className="lg:col-span-8 glass-panel p-8 rounded-3xl">
              <h3 className="text-xl font-display font-semibold mb-6">Feature Importance Analysis</h3>
              <p className="text-muted-foreground text-sm mb-8">
                The neural network assigns weights to various inputs. Bars moving right (red) indicate factors increasing the risk score, while bars moving left (green) decrease it. Length indicates the relative weight.
              </p>

              <div className="space-y-6">
                {explainMutation.data.factors.map((factor, i) => {
                  const isPositive = factor.direction === 'increases_risk';
                  const width = `${factor.weight * 100}%`;
                  
                  return (
                    <div key={i} className="relative">
                      <div className="flex justify-between items-end mb-2">
                        <div className="flex items-center">
                          <span className="font-medium text-foreground">{factor.factor}</span>
                          {getImpactIcon(factor.direction)}
                        </div>
                        <span className="font-mono text-sm text-muted-foreground">{factor.value}</span>
                      </div>
                      
                      {/* Bidirectional Bar Chart implementation */}
                      <div className="relative h-4 bg-secondary rounded-full overflow-hidden flex items-center">
                        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border z-10" />
                        
                        <div className="flex-1 flex justify-end">
                          {!isPositive && factor.direction !== 'neutral' && (
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width }}
                              transition={{ duration: 1, delay: i * 0.1 }}
                              className="h-full bg-risk-low rounded-l-full"
                            />
                          )}
                        </div>
                        <div className="flex-1">
                          {isPositive && (
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width }}
                              transition={{ duration: 1, delay: i * 0.1 }}
                              className="h-full bg-risk-critical rounded-r-full"
                            />
                          )}
                        </div>
                      </div>
                      
                      <p className="text-xs text-muted-foreground mt-2">{factor.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!explainMutation.isSuccess && !explainMutation.isPending && (
        <div className="h-64 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border/50 rounded-3xl">
          <p>Select a zone and analyze to view the neural network's reasoning.</p>
        </div>
      )}
    </div>
  );
}
