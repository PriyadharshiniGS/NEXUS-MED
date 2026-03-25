import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Activity, 
  Map as MapIcon, 
  Database, 
  BrainCircuit, 
  Cpu, 
  LineChart,
  Play,
  RotateCcw,
  RefreshCw
} from "lucide-react";
import { 
  useGetSimulationStatus, 
  useAdvanceSimulation, 
  useResetSimulation 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: simStatus, isLoading: statusLoading } = useGetSimulationStatus({
    query: { refetchInterval: 10000 } // Auto refresh status
  });

  const advanceSim = useAdvanceSimulation({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries();
        toast({
          title: "Simulation Advanced",
          description: "Time has moved forward. Data updated.",
        });
      }
    }
  });

  const resetSim = useResetSimulation({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries();
        toast({
          title: "Simulation Reset",
          description: "All parameters returned to day zero.",
        });
      }
    }
  });

  const navItems = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/map", label: "City Map", icon: MapIcon },
    { href: "/resources", label: "Resources", icon: Database },
    { href: "/allocation", label: "AI Allocation", icon: BrainCircuit },
    { href: "/explainer", label: "AI Explainer", icon: Cpu },
    { href: "/history", label: "History", icon: LineChart },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 glass-panel border-y-0 border-l-0 z-20 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Activity className="w-6 h-6 text-primary mr-3" />
          <h1 className="font-display font-bold text-lg text-foreground tracking-wide">
            NEXUS <span className="text-primary font-light">MED</span>
          </h1>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className={cn(
                  "w-5 h-5 mr-3 transition-colors duration-200",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )} />
                {item.label}
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary box-glow" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/50">
          <div className="bg-secondary/50 rounded-xl p-4 border border-border/50">
            <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">System Status</p>
            <div className="flex items-center">
              <div className="w-2 h-2 rounded-full bg-risk-low animate-pulse mr-2" />
              <span className="text-sm text-foreground">Online & Active</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Abstract subtle background image */}
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none mix-blend-screen"
          style={{ 
            backgroundImage: `url(${import.meta.env.BASE_URL}images/medical-bg.png)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />

        {/* Header */}
        <header className="h-16 flex-shrink-0 glass-panel border-x-0 border-t-0 z-10 flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <h2 className="font-display text-xl font-semibold">
              {navItems.find(i => i.href === location)?.label || "Dashboard"}
            </h2>
            {statusLoading ? (
              <RefreshCw className="w-4 h-4 text-muted-foreground animate-spin" />
            ) : simStatus ? (
              <div className="flex items-center space-x-3 text-sm">
                <span className="px-3 py-1 rounded-full bg-secondary text-muted-foreground border border-border">
                  Day <span className="text-foreground font-mono font-medium">{simStatus.currentStep}</span>
                </span>
                <span className="text-muted-foreground">
                  {simStatus.currentDate ? format(new Date(simStatus.currentDate), 'MMM dd, yyyy') : 'N/A'}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-primary/20 text-primary uppercase tracking-wider">
                  {simStatus.diseaseType}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => resetSim.mutate()}
              disabled={resetSim.isPending}
              className="flex items-center px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground bg-secondary hover:bg-secondary/80 hover:text-foreground border border-border transition-all disabled:opacity-50"
            >
              <RotateCcw className={cn("w-4 h-4 mr-2", resetSim.isPending && "animate-spin")} />
              Reset
            </button>
            <button
              onClick={() => advanceSim.mutate()}
              disabled={advanceSim.isPending}
              className="flex items-center px-5 py-2 rounded-lg text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:transform-none"
            >
              <Play className="w-4 h-4 mr-2 fill-current" />
              Advance 1 Day
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-6 z-0 scrollbar-hide">
          <div className="max-w-7xl mx-auto pb-12">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
