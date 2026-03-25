import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}

export function getRiskColor(level: string): string {
  switch (level.toLowerCase()) {
    case 'critical': return 'text-risk-critical border-risk-critical/30 bg-risk-critical/10';
    case 'high': return 'text-risk-high border-risk-high/30 bg-risk-high/10';
    case 'medium': return 'text-risk-medium border-risk-medium/30 bg-risk-medium/10';
    case 'low': return 'text-risk-low border-risk-low/30 bg-risk-low/10';
    default: return 'text-muted-foreground border-muted bg-muted/50';
  }
}

export function getRiskColorHex(level: string): string {
  switch (level.toLowerCase()) {
    case 'critical': return '#f03e65';
    case 'high': return '#f58a2c';
    case 'medium': return '#facf0a';
    case 'low': return '#1cbd68';
    default: return '#64748b';
  }
}
