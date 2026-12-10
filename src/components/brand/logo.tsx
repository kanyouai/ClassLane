import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <Image
      src="/brand/classlane-mark.png"
      alt=""
      width={size}
      height={size}
      className="shrink-0"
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
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <div className="min-w-0">
        <span className={cn(
          "block font-display font-extrabold leading-none tracking-tight",
          compact ? "text-lg" : "text-[1.4rem]",
          inverse ? "text-white" : "text-foreground",
        )}>
          ClassLane
        </span>
        <span className={cn("mt-1 block text-[11px] leading-none font-medium", inverse ? "text-sidebar-fg" : "text-muted")}>
          by KanyouAI
        </span>
      </div>
    </div>
  );
}
