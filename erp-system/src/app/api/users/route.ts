import { authorizeApi } from "@/lib/api";
import { listUsers } from "@/lib/users/queries";

/** GET /api/users — requires users.read (401 if signed out, 403 if not allowed). */
export async function GET() {
  const { error } = await authorizeApi("users.read");
  if (error) return error;

  const users = await listUsers();
  return Response.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      isActive: u.isActive,
      role: u.role?.name ?? null,
    })),
  });
}
