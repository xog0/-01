import NextAuth from "next-auth";

import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Redirects visitors without a session to /login before any page renders.
// This is a fast first gate only; pages re-check with requireUser().
export default auth;

export const config = {
  // Everything except Auth.js endpoints, Next.js assets and static files.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
