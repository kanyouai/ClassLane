"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import type { ActionState } from "@/lib/actions/auth";
import { brandColour, defaultAccent, defaultPrimary } from "@/lib/academy-brand";
import { getSessionUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const colour = z.string().trim().regex(brandColour, "Enter a colour such as #2946dc.").or(z.literal(""));
const fields = z.object({
  name: z.string().trim().max(64, "Enter an academy name of 64 characters or fewer."),
  primary: colour,
  accent: colour,
});

export async function saveAcademyBrand(_previous: ActionState, form: FormData): Promise<ActionState> {
  const actor = await getSessionUser();
  if (actor?.role !== "ADMIN") return { error: "Only administrators can change academy branding." };

  const reset = form.get("brandAction") === "reset";
  const settings = fields.safeParse({
    name: reset ? "" : form.get("name"),
    primary: reset ? "" : form.get("primary"),
    accent: reset ? "" : form.get("accent"),
  });
  if (!settings.success) return { error: settings.error.issues[0].message };

  const removeLogo = reset || form.get("removeLogo") === "on";
  const image = form.get("logo");
  let brandLogo: Uint8Array<ArrayBuffer> | null | undefined = removeLogo ? null : undefined;
  let brandLogoKey: string | null | undefined = removeLogo ? null : undefined;
  if (!reset && image instanceof File && image.size > 0) {
    if (removeLogo) return { error: "Choose either a replacement logo or Remove current logo." };
    if (image.size > 2 * 1024 * 1024) return { error: "Choose a logo that's 2 MB or smaller." };
    try {
      const decoder = sharp(await image.arrayBuffer(), { limitInputPixels: 16_000_000 });
      const info = await decoder.metadata();
      if (!info.format || !["png", "jpeg", "webp"].includes(info.format) || (info.pages ?? 1) > 1) {
        return { error: "Choose a static PNG, JPEG, or WebP image." };
      }
      const png = await decoder.rotate().resize(320, 320, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
      brandLogo = Uint8Array.from(png);
      brandLogoKey = createHash("sha256").update(png).digest("hex");
    } catch {
      return { error: "This image couldn't be opened. Choose a valid PNG, JPEG, or WebP." };
    }
  }

  const primary = settings.data.primary.toLowerCase();
  const accent = settings.data.accent.toLowerCase();
  const data = {
    brandName: settings.data.name || null,
    brandPrimary: primary && primary !== defaultPrimary ? primary : null,
    brandAccent: accent && accent !== defaultAccent ? accent : null,
    brandLogo,
    brandLogoKey,
  };
  await prisma.campusSetting.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  revalidatePath("/", "layout");
  return { success: reset ? "ClassLane branding restored." : "Academy branding saved." };
}
