import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { db } from "@/lib/db";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: { name: string; label: string } | null;
  permissions: string[];
};

/**
 * The signed-in, active user with their role and permissions, or null.
 * Read fresh from the database (once per request), so role changes and
 * deactivation take effect immediately.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      role: {
        select: {
          name: true,
          description: true,
          permissions: { select: { permission: { select: { key: true } } } },
        },
      },
    },
  });
  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role ? { name: user.role.name, label: user.role.description } : null,
    permissions: user.role?.permissions.map((rp) => rp.permission.key) ?? [],
  };
});

/**
 * Returns the current user or redirects to /login.
 * Call this in every protected page, action and route handler:
 * the proxy check alone is not enough.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
