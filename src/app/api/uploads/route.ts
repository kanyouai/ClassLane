import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getSessionUser } from "@/lib/current-user";
import { canManageClass } from "@/lib/permissions";
import { BLOB_PREFIX, MAX_UPLOAD_BYTES } from "@/lib/storage";

// Issues short-lived tokens so the browser can upload straight to Vercel Blob,
// bypassing the 4.5MB serverless request body limit (needed for recordings).
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const sessionUser = await getSessionUser();
        if (!sessionUser || !["ADMIN", "TUTOR", "ASSISTANT"].includes(sessionUser.role)) {
          throw new Error("Not authorized.");
        }

        const match = pathname.match(new RegExp(`^${BLOB_PREFIX}(\\d+)/`));
        const classId = match ? Number(match[1]) : 0;
        if (!classId || !(await canManageClass(Number(sessionUser.id), sessionUser.role, classId))) {
          throw new Error("You don't have access to this class.");
        }

        return { maximumSizeInBytes: MAX_UPLOAD_BYTES, addRandomSuffix: false };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
