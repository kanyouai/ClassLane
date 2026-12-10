import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const logoKey = new URL(request.url).searchParams.get("v");
  if (!logoKey || !/^[\da-f]{64}$/.test(logoKey)) return new Response(null, { status: 404 });

  const academy = await prisma.campusSetting.findFirst({
    where: { id: 1, brandLogoKey: logoKey },
    select: { brandLogo: true },
  });
  if (!academy?.brandLogo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(academy.brandLogo), {
    headers: {
      "Content-Type": "image/png",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300",
    },
  });
}
