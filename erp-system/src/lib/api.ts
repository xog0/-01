import "server-only";

import { can, type Permission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Guard for route handlers. Returns the user, or a JSON error response:
 * 401 when not signed in, 403 when the permission is missing.
 */
export async function authorizeApi(permission: Permission) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: Response.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!can(user, permission)) {
    return { error: Response.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user };
}
