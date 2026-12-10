import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "gray" | "blue" | "purple" | "green" | "amber" | "red";

const toneClasses: Record<Tone, string> = {
  gray: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  purple: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  green: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function Badge({
  tone = "gray",
  className,
  ...props
}: { tone?: Tone } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

export function statusTone(status: string): Tone {
  const map: Record<string, Tone> = {
    ACTIVE: "green",
    PAID: "green",
    SOLVED: "green",
    CLOSED: "gray",
    COMPLETED: "gray",
    INACTIVE: "gray",
    WITHDRAWN: "gray",
    PARTIAL: "amber",
    IMPROVING: "amber",
    IN_PROGRESS: "amber",
    OPEN: "red",
    UNPAID: "red",
    LOW: "gray",
    MEDIUM: "amber",
    HIGH: "red",
  };
  return map[status] ?? "gray";
}
