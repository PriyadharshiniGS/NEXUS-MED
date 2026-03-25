import { 
  useGetStatsSummary, 
  useGetZones 
} from "@workspace/api-client-react";
import { formatNumber, getRiskColor } from "@/lib/utils";
import { Activity, AlertTriangle, HeartPulse, Skull } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStatsSummary({
    query: { refetchInterval: 10000 }
  });
  
  const { data: zonesData, isLoading: zonesLoading } = useGetZones({
    query: { refetchInterval: 10000 }
  });

  const isLoading = statsLoading || zonesLoading;

  if (isLoading && !stats) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Active Cases",
      value: stats?.totalActiveCases || 0,
      icon: Activity,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20"
    },
    {
      title: "Critical Zones",
      value: stats?.criticalZones || 0,
      icon: AlertTriangle,
      color: "text-risk-critical",
      bg: "bg-risk-critical/10",
      border: "border-risk-critical/20"
    },
    {
      title: "Recoveries",
      value: stats?.totalRecoveries || 0,
      icon: HeartPulse,
      color: "text-risk-low",
      bg: "bg-risk-low/10",
      border: "border-risk-low/20"
    },
    {
      title: "Fatalities",
      value: stats?.totalDeaths || 0,
      icon: Skull,
      color: "text-muted-foreground",
      bg: "bg-muted/20",
      border: "border-muted/30"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={card.title}
              className="glass-panel p-6 rounded-2xl relative overflow-hidden group"
            >
              <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full ${card.bg} blur-2xl group-hover:scale-150 transition-transform duration-500`} />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-muted-foreground">{card.title}</h3>
                  <div className={`p-2 rounded-xl ${card.bg} ${card.border} border`}>
                    <Icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
                <div className="flex items-baseline space-x-2">
                  <h2 className="text-3xl font-display font-bold text-foreground">
                    {formatNumber(card.value)}
                  </h2>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Overview */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 glass-panel p-6 rounded-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-display font-semibold">City Zones Overview</h3>
            <span className="text-sm text-muted-foreground">Avg Spread: <span className="text-primary font-mono">{stats?.averageSpreadRate.toFixed(2)}</span></span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {zonesData?.zones.slice(0, 6).map((zone, i) => (
              <div key={zone.id} className="bg-secondary/50 border border-border rounded-xl p-4 hover:border-primary/50 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-sm truncate pr-2">{zone.name}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${getRiskColor(zone.riskLevel)}`}>
                    {zone.riskLevel}
                  </span>
                </div>
                <div className="text-2xl font-mono text-foreground mb-1">{formatNumber(zone.activeCases)}</div>
                <div className="text-xs text-muted-foreground flex justify-between">
                  <span>Cases</span>
                  <span className="text-risk-critical">+{zone.newCases} today</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Resources Summary */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-panel p-6 rounded-2xl flex flex-col"
        >
          <h3 className="text-lg font-display font-semibold mb-6">Resource Stress</h3>
          
          <div className="flex-1 flex items-center justify-center">
            <div className="relative w-48 h-48">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  className="text-secondary stroke-current"
                  strokeWidth="8"
                  cx="50" cy="50" r="40" fill="transparent"
                ></circle>
                <circle
                  className={`${stats && stats.resourceUtilization > 80 ? 'text-risk-critical' : 'text-primary'} stroke-current transition-all duration-1000 ease-out`}
                  strokeWidth="8"
                  strokeLinecap="round"
                  cx="50" cy="50" r="40" fill="transparent"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * (stats?.resourceUtilization || 0)) / 100}
                ></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-display font-bold text-foreground">
                  {stats?.resourceUtilization.toFixed(0)}%
                </span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Utilization</span>
              </div>
            </div>
          </div>
          
          <div className="mt-6 text-center text-sm text-muted-foreground">
            System running at {stats && stats.resourceUtilization > 80 ? 'critical' : 'optimal'} capacity.
          </div>
        </motion.div>
      </div>
    </div>
  );
}
