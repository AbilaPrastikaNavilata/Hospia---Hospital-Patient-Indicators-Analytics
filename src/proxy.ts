import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export const config = {
  // Protect all dashboard routes while ignoring assets and normal API routes
  matcher: ["/dashboard/:path*", "/login", "/"],
};

export function proxy(request: any) {
  return auth(request as any);
}
