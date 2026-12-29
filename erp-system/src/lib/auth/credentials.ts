import "server-only";

import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";

// A valid bcrypt hash of a random string. Comparing against it when the user
// does not exist keeps response times similar, so emails cannot be probed.
const DUMMY_HASH = "$2b$12$3K9dvpruEICKbv4hbviolOffOGbsH7FuwAkbjua1b9haeJqBEIWsS";

export async function verifyCredentials(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    await verifyPassword(password, DUMMY_HASH);
    return null;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return { id: user.id, name: user.name, email: user.email };
}
