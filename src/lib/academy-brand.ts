import { cache, type CSSProperties } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export const brandColour = /^#[\da-f]{6}$/i;
export const defaultPrimary = "#2946dc";
export const defaultAccent = "#b9f5e1";

export type AcademyIdentity = {
  name: string | null;
  logoUrl: string | null;
};

export const getAcademyBrand = cache(async () => {
  await connection();
  const settings = await prisma.campusSetting.findUnique({
    where: { id: 1 },
    select: { brandName: true, brandPrimary: true, brandAccent: true, brandLogoKey: true },
  });
  return {
    name: settings?.brandName ?? null,
    primary: settings?.brandPrimary ?? null,
    accent: settings?.brandAccent ?? null,
    logoUrl: settings?.brandLogoKey ? `/brand/academy-logo?v=${settings.brandLogoKey}` : null,
  };
});

function rgb(hex: string) {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

function luminance(channels: number[]) {
  const [r, g, b] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function readableColour(hex: string, background: string, lighten: boolean) {
  const channels = rgb(hex);
  const against = luminance(rgb(background));
  const target = lighten ? 255 : 0;
  for (let step = 0; step <= 20; step++) {
    const adjusted = channels.map((channel) => Math.round(channel + (target - channel) * step / 20));
    const current = luminance(adjusted);
    const ratio = (Math.max(current, against) + 0.05) / (Math.min(current, against) + 0.05);
    if (ratio >= 4.5) return `#${adjusted.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  }
  return lighten ? "#ffffff" : "#000000";
}

export function academyTheme(primary: string | null, accent: string | null) {
  const style: CSSProperties & Record<string, string> = {};
  if (primary) {
    style["--academy-primary-light"] = readableColour(primary, "#f3f5fb", false);
    style["--academy-primary-dark"] = readableColour(primary, "#19243c", true);
  }
  if (accent) {
    style["--academy-accent"] = readableColour(accent, "#2a385f", true);
  }
  return style;
}
