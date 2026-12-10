import * as React from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "secondary" | "success" | "warning" | "danger";
  className?: string;
}) {
  const toneClasses: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    danger: "bg-danger/10 text-danger",
  };

  return (
    <div className={cn("rounded-xl border border-border bg-surface p-4 flex items-center gap-3 shadow-sm", className)}>
      {Icon && (
        <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0", toneClasses[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs text-muted truncate">{label}</p>
        <p className="text-xl font-semibold text-foreground truncate">{value}</p>
      </div>
    </div>
  );
}
