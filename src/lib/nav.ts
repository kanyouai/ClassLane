import type { Role } from "@prisma/client";
import { LayoutDashboard, Users, GraduationCap, BookOpen, FolderOpen, ClipboardList, Settings,
  Upload, NotebookPen, CalendarDays, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/dashboard", label: "Operations", icon: LayoutDashboard },
    { href: "/classes", label: "Classes", icon: BookOpen },
    { href: "/students", label: "Students", icon: GraduationCap },
    { href: "/tutors", label: "Tutors", icon: Users },
    { href: "/parents", label: "Guardians", icon: Users },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
  TUTOR: [
    { href: "/tutor/dashboard", label: "Teaching", icon: LayoutDashboard },
    { href: "/tutor/classes", label: "My Classes", icon: BookOpen },
    { href: "/tutor/uploads", label: "Share Materials", icon: Upload },
    { href: "/tutor/marks", label: "Assessment Results", icon: ClipboardList },
  ],
  ASSISTANT: [
    { href: "/assistant/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/assistant/classes", label: "Assigned Classes", icon: BookOpen },
    { href: "/assistant/uploads", label: "Upload Material", icon: Upload },
    { href: "/assistant/notes", label: "Practice Notes", icon: NotebookPen },
    { href: "/assistant/mistakes", label: "Mistake Drafts", icon: ClipboardList },
  ],
  STUDENT: [
    { href: "/student/dashboard", label: "Today", icon: CalendarDays },
    { href: "/student/classes", label: "My Classes", icon: BookOpen },
    { href: "/student/files", label: "Materials", icon: FolderOpen },
    { href: "/student/recordings", label: "Recordings", icon: ClipboardList },
    { href: "/student/marks", label: "Published Results", icon: GraduationCap },
  ],
  PARENT: [{ href: "/parent/progress", label: "Child Progress", icon: GraduationCap }],
  SUPPORT: [],
};
