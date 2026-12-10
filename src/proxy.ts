import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);
export default auth;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/students/:path*",
    "/tutors/:path*",
    "/classes/:path*",
    "/enrollments/:path*",
    "/materials/:path*",
    "/marks/:path*",
    "/mistakes/:path*",
    "/parents/:path*",
    "/payments/:path*",
    "/tickets/:path*",
    "/ai/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/tutor/:path*",
    "/assistant/:path*",
    "/student/:path*",
    "/parent/:path*",
  ],
};
