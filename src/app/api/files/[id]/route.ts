import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await db.storedFile.findUnique({ where: { id } });
  if (!file) return new NextResponse("Not found", { status: 404 });

  if (!file.isPublic) {
    const user = await currentUser();
    let allowed = user?.role === "ADMIN";
    if (user && !allowed && file.fundId) {
      allowed = !!(await db.fundMember.findUnique({ where: { userId_fundId: { userId: user.id, fundId: file.fundId } } }));
    }
    // Same 404 either way, so private file ids can't be probed.
    if (!allowed) return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      "Content-Disposition": `inline; filename="${file.filename.replace(/"/g, "")}"`,
      "Cache-Control": file.isPublic ? "public, max-age=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
