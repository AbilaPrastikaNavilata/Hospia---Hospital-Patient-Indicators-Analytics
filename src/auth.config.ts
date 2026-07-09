import type { NextAuthConfig } from "next-auth";

// Halaman yang hanya boleh diakses admin
const ADMIN_ONLY_PATHS = [
  "/dashboard/patients",
  "/dashboard/wards",
];

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard");

      if (isOnDashboard) {
        if (!isLoggedIn) return false;

        // Block perawat dari halaman admin-only
        const role = (auth?.user as any)?.role;
        const isAdminOnly = ADMIN_ONLY_PATHS.some(p => nextUrl.pathname.startsWith(p));
        if (isAdminOnly && role !== "admin") {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }

        return true;
      } else if (isLoggedIn && (nextUrl.pathname === "/login" || nextUrl.pathname === "/")) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
