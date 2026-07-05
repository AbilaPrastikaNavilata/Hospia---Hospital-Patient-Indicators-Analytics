import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // Protect all dashboard routes while ignoring assets and normal API routes
  matcher: ["/dashboard/:path*", "/login", "/"],
};
