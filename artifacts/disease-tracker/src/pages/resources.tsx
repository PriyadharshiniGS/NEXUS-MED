import { useState } from "react";
import { useGetResources, useUpdateResource, useGetZones } from "@workspace/api-client-react";
import { formatNumber } from "@/lib/utils";
import { motion } from "framer-motion";
import { Search, Database, Stethoscope, Shield, Pill, Truck, Edit2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const iconMap: Record<string, any> = {
  "ICU Beds": Activity,
  "Ventilators": Stethoscope,
  "PPE Kits": Shield,
  "Medicines": Pill,
  "Oxygen Cylinders": Database,
  "Ambulances": Truck
};

// Generic fallback icon
import { Activity } from "lucide-react";

export default function Resources() {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingResource, setEditingResource] = useState<any>(null);
  const [editValue, setEditValue] = useState("");
  
  const { toast } = useToast();
  const { data, isLoading } = useGetResources({ query: { refetchInterval: 10000 } });
  
  const updateMutation = useUpdateResource({
    mutation: {
      onSuccess: () => {
        toast({ title: "Resource Updated", description: "Inventory successfully updated." });
        setEditingResource(null);
      }
    }
  });

  if (isLoading && !data) {
    return <div className="h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const filtered = data?.resources.filter(r => 
    r.zoneName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.resourceType.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleSave = () => {
    if (!editingResource) return;
    updateMutation.mutate({
      data: {
        resourceId: editingResource.id,
        available: parseInt(editValue, 10)
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Resource Inventory</h1>
          <p className="text-muted-foreground">Manage and track medical supplies across zones</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input 
            type="text"
            placeholder="Search by zone or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-card border border-border rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/50 text-muted-foreground text-sm uppercase tracking-wider border-b border-border">
                <th className="px-6 py-4 font-medium">Resource Type</th>
                <th className="px-6 py-4 font-medium">Zone</th>
                <th className="px-6 py-4 font-medium">Availability</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.map((resource, i) => {
                const Icon = iconMap[resource.resourceType] || Activity;
                const percentage = (resource.available / resource.total) * 100;
                const isCritical = resource.available <= resource.criticalThreshold;
                
                return (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    key={resource.id} 
                    className="hover:bg-secondary/20 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className={`p-2 rounded-lg mr-3 ${isCritical ? 'bg-risk-critical/10 text-risk-critical' : 'bg-primary/10 text-primary'}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{resource.resourceType}</p>
                          <p className="text-xs text-muted-foreground">Unit: {resource.unit}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{resource.zoneName}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col w-full max-w-[200px] gap-1">
                        <div className="flex justify-between text-xs font-mono">
                          <span className={isCritical ? 'text-risk-critical font-bold' : 'text-foreground'}>
                            {formatNumber(resource.available)}
                          </span>
                          <span className="text-muted-foreground">/ {formatNumber(resource.total)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${isCritical ? 'bg-risk-critical' : 'bg-primary'}`} 
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => { setEditingResource(resource); setEditValue(resource.available.toString()); }}
                        className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </motion.tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                    No resources found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-panel w-full max-w-md p-6 rounded-2xl border border-border shadow-2xl relative"
          >
            <button 
              onClick={() => setEditingResource(null)}
              className="absolute top-4 right-4 p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-display font-semibold mb-1">Update Inventory</h3>
            <p className="text-sm text-muted-foreground mb-6">
              {editingResource.resourceType} in {editingResource.zoneName}
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Available Quantity</label>
                <input 
                  type="number" 
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:border-primary font-mono"
                  min="0"
                  max={editingResource.total}
                />
              </div>
              <button 
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="w-full py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
