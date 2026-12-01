import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { clientIp } from "./auth";

export async function audit(
  userId: string | null,
  action: string,
  entity: string,
  entityId: string,
  detail?: Prisma.InputJsonValue,
) {
  await db.auditLog.create({
    data: { userId, action, entity, entityId, detail, ip: await clientIp().catch(() => null) },
  });
}
