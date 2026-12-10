"use client";

import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";
import type { AcademyIdentity } from "@/lib/academy-brand";
import { cn } from "@/lib/utils";

const AcademyBrand = createContext<AcademyIdentity>({ name: null, logoUrl: null });

export function AcademyBrandProvider({ brand, children }: { brand: AcademyIdentity; children: ReactNode }) {
  return <AcademyBrand.Provider value={brand}>{children}</AcademyBrand.Provider>;
}

export function LogoMark({ size = 36 }: { size?: number }) {
  const { logoUrl } = useContext(AcademyBrand);
  return (
    <Image
      src={logoUrl ?? "/brand/classlane-mark.png"}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", logoUrl && "rounded-md bg-white p-0.5")}
      unoptimized
    />
  );
}

export function LogoWordmark({
  size = 40,
  inverse = false,
  compact = false,
  className,
}: {
  size?: number;
  inverse?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { name } = useContext(AcademyBrand);
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <div className="min-w-0">
        <span className={cn(
          "block truncate font-display font-extrabold leading-none tracking-tight",
          compact ? "text-lg" : "text-[1.4rem]",
          inverse ? "text-white" : "text-foreground",
        )}>
          {name ?? "ClassLane"}
        </span>
        <span className={cn("mt-1 block text-[11px] leading-none font-medium", inverse ? "text-sidebar-fg" : "text-muted")}>
          {name ? "ClassLane by KanyouAI" : "by KanyouAI"}
        </span>
      </div>
    </div>
  );
}
