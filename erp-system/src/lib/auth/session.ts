import "server-only";

import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { db } from "@/lib/db";

/**
 * Returns the signed-in, active user or redirects to /login.
 * Call this in every protected page, action and route handler:
 * the proxy check alone is not enough.
 */
export async function requireUser() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  // Re-read from the database so a deactivated user loses access right away.
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, isActive: true },
  });
  if (!user || !user.isActive) redirect("/login");

  return user;
}
