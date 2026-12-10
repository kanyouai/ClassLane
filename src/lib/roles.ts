import type { Role } from "@prisma/client";

export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/dashboard",
  TUTOR: "/tutor/dashboard",
  ASSISTANT: "/assistant/dashboard",
  STUDENT: "/student/dashboard",
  PARENT: "/parent/progress",
  SUPPORT: "/login",
};

// Paths under these prefixes require the matching role. Admin routes are
// unprefixed (e.g. /students, /marks) per the product spec, so they're
// listed explicitly instead of sharing a common prefix.
export const ADMIN_PATHS = [
  "/dashboard",
  "/students",
  "/tutors",
  "/classes",
  "/enrollments",
  "/materials",
  "/marks",
  "/mistakes",
  "/parents",
  "/payments",
  "/tickets",
  "/ai",
  "/reports",
  "/settings",
];

export const ROLE_PREFIXES: Partial<Record<Role, string>> = {
  TUTOR: "/tutor",
  ASSISTANT: "/assistant",
  STUDENT: "/student",
  PARENT: "/parent",
};

export function roleForPath(pathname: string): Role | null {
  for (const [role, prefix] of Object.entries(ROLE_PREFIXES)) {
    if (prefix && (pathname === prefix || pathname.startsWith(prefix + "/"))) {
      return role as Role;
    }
  }
  if (ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return "ADMIN";
  }
  return null;
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  ASSISTANT: "Assistant",
  STUDENT: "Student",
  PARENT: "Guardian",
  SUPPORT: "Former support agent",
};
