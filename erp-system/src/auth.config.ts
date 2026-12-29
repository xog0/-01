import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js settings (no database access).
 * Shared by `src/proxy.ts` and the full config in `src/auth.ts`.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // one work day
  providers: [], // added in src/auth.ts
  callbacks: {
    // Optimistic check used by the proxy: is there a session cookie at all?
    authorized({ auth, request }) {
      // The login page stays reachable even with a cookie, so a user whose
      // account was deactivated is not bounced between /login and /.
      if (request.nextUrl.pathname === "/login") return true;
      return Boolean(auth?.user); // false → redirect to /login?callbackUrl=...
    },
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
