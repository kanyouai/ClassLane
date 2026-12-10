import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { canViewClass } from "@/lib/permissions";
import { readUploadedFile } from "@/lib/storage";
import { campusId } from "@/lib/campus-db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { id } = await params;
  const fileId = campusId(id);
  if (!fileId) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const material = await prisma.material.findUnique({ where: { id: fileId } });
  if (!material) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const allowed = await canViewClass(Number(sessionUser.id), sessionUser.role, material.classId);
  if (!allowed) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  try {
    const body = await readUploadedFile(material.filePath);
    if (!body) throw new Error("missing");
    const mimeType = material.mimeType || "application/octet-stream";
    const disposition = /^(audio|video)\/[a-z0-9.+-]+$/i.test(mimeType) ? "inline" : "attachment";
    return new NextResponse(body, {
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `${disposition}; filename="${encodeURIComponent(material.fileName)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'",
      },
    });
  } catch {
    return NextResponse.json({ error: "File missing on server." }, { status: 404 });
  }
}
