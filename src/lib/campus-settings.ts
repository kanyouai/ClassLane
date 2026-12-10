import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const getCampusTimeZone = cache(async () => {
  const settings = await prisma.campusSetting.findUnique({ where: { id: 1 }, select: { timeZone: true } });
  return settings?.timeZone ?? "UTC";
});
