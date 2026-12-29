import "server-only";

import { can, type Permission } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";

/**
 * For server actions: the signed-in user if they hold the permission, else null.
 * Hiding a button is not protection, so every action must call this.
 */
export async function userWithPermission(permission: Permission) {
  const user = await requireUser();
  return can(user, permission) ? user : null;
}
