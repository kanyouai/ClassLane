import type { NextAuthConfig } from "next-auth";
import { roleForPath, ROLE_HOME } from "@/lib/roles";

// The proxy checks the session without querying the database.
// The Credentials provider is added in lib/auth.ts.
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role;
        token.authVersion = user.authVersion;
      }
      return token.role === "SUPPORT" ? null : token;
    },
    session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.authVersion = token.authVersion;
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const requiredRole = roleForPath(pathname);
      if (!requiredRole) return true;

      const role = auth?.user?.role;
      if (!role) return false;
      if (role !== requiredRole) {
        return Response.redirect(new URL(ROLE_HOME[role], request.nextUrl.origin));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
