import { useState } from "react";
import { useAiAllocate } from "@workspace/api-client-react";
import { BrainCircuit, Loader2, ArrowRight, Zap, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getRiskColor, formatNumber } from "@/lib/utils";

export default function AiAllocation() {
  const [diseaseType, setDiseaseType] = useState("COVID-19");
  
  const allocateMutation = useAiAllocate();

  const handleRunAi = () => {
    allocateMutation.mutate({
      data: { diseaseType }
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'urgent': return 'bg-risk-critical/20 text-risk-critical border-risk-critical/30';
      case 'high': return 'bg-risk-high/20 text-risk-high border-risk-high/30';
      case 'medium': return 'bg-risk-medium/20 text-risk-medium border-risk-medium/30';
      default: return 'bg-risk-low/20 text-risk-low border-risk-low/30';
    }
  };

  return (
    <div className="space-y-8">
      <div className="glass-panel p-8 rounded-3xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-primary/20">
        <div className="absolute right-0 top-0 w-1/2 h-full opacity-20 pointer-events-none">
          <img src={`${import.meta.env.BASE_URL}images/ai-core.png`} alt="AI Core" className="w-full h-full object-cover object-right mix-blend-screen" />
        </div>
        
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center space-x-3 mb-3">
            <BrainCircuit className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-display font-bold text-foreground">NEXUS Allocator</h1>
          </div>
          <p className="text-muted-foreground mb-6 text-lg">
            Utilize advanced predictive models to dynamically route medical supplies to zones with the highest projected need.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <select 
              value={diseaseType}
              onChange={(e) => setDiseaseType(e.target.value)}
              className="bg-card border border-border text-foreground px-4 py-3 rounded-xl focus:outline-none focus:border-primary"
            >
              <option value="COVID-19">COVID-19 Model</option>
              <option value="Dengue">Dengue Model</option>
            </select>
            <button 
              onClick={handleRunAi}
              disabled={allocateMutation.isPending}
              className="flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-50"
            >
              {allocateMutation.isPending ? (
                <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing Data...</>
              ) : (
                <><Zap className="w-5 h-5 mr-2 fill-current" /> Run Optimization</>
              )}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {allocateMutation.isSuccess && allocateMutation.data && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Summary Panel */}
            <div className="lg:col-span-1 space-y-6">
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">Model Confidence</h3>
                <div className="flex items-end mb-2">
                  <span className="text-5xl font-display font-bold text-primary">{(allocateMutation.data.modelConfidence * 100).toFixed(1)}%</span>
                </div>
                <p className="text-sm text-muted-foreground mb-6">Based on latest historical spread data and current capacity.</p>
                
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">Analysis Summary</h3>
                <p className="text-foreground leading-relaxed">
                  {allocateMutation.data.summary}
                </p>
              </div>

              <div className="glass-panel p-6 rounded-2xl border-l-4 border-l-risk-critical">
                <div className="flex items-center space-x-2 mb-4">
                  <AlertCircle className="w-5 h-5 text-risk-critical" />
                  <h3 className="font-semibold text-foreground">Critical Intervention Zones</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {allocateMutation.data.criticalZones.map(zone => (
                    <span key={zone} className="px-3 py-1 rounded bg-secondary text-sm border border-border">{zone}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Recommendations List */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-display font-semibold mb-4 px-2">Recommended Transfers</h3>
              
              {allocateMutation.data.recommendations.map((rec, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={i}
                  className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row gap-4 sm:items-center justify-between border-l-2 border-l-primary hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-lg">{rec.zoneName}</h4>
                      <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase border ${getPriorityColor(rec.priority)}`}>
                        {rec.priority}
                      </span>
                    </div>
                    
                    <div className="flex items-center text-sm mb-3">
                      <span className="text-muted-foreground mr-2">{rec.resourceType}:</span>
                      <span className="font-mono bg-secondary px-2 py-0.5 rounded text-foreground">{formatNumber(rec.currentAmount)}</span>
                      <ArrowRight className="w-4 h-4 mx-2 text-primary" />
                      <span className="font-mono bg-primary/20 text-primary px-2 py-0.5 rounded">{formatNumber(rec.recommendedAmount)}</span>
                    </div>
                    
                    <p className="text-sm text-muted-foreground bg-background/50 p-3 rounded-lg border border-border/50">
                      {rec.reason}
                    </p>
                  </div>
                  
                  <button className="flex-shrink-0 px-4 py-2 bg-secondary hover:bg-primary hover:text-primary-foreground text-foreground text-sm font-medium rounded-xl transition-colors border border-border">
                    Execute Transfer
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {!allocateMutation.isSuccess && !allocateMutation.isPending && (
        <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border/50 rounded-3xl">
          <BrainCircuit className="w-12 h-12 mb-4 opacity-20" />
          <p>Select a model and run optimization to view recommendations.</p>
        </div>
      )}
    </div>
  );
}
