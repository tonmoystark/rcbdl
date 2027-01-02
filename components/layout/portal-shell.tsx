"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeDollarSign,
  BarChart3,
  Bell,
  BookCheck,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { getNavigation, type PortalRole } from "@/lib/navigation";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Drawer } from "@/components/ui/drawer";

const navigationIcons: Record<string, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  "book-open": BookOpen,
  "clipboard-list": ClipboardList,
  "book-marked": BookMarked,
  "badge-dollar-sign": BadgeDollarSign,
  bell: Bell,
  "book-check": BookCheck,
  users: Users,
  "graduation-cap": GraduationCap,
  "chart-no-axes-combined": BarChart3,
  settings: Settings,
};

export function PortalShell({
  role,
  userName,
  children,
}: {
  role: PortalRole;
  userName: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigation = getNavigation(role);

  const nav = (
    <nav className="space-y-1">
      {navigation.map((item) => {
        const Icon = navigationIcons[item.icon];
        const isActive =
          pathname === item.href ||
          (item.href !== `/${role.toLowerCase()}` &&
            pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              isActive
                ? "bg-primary-soft font-semibold text-primary"
                : "hover:bg-primary-soft"
            }`}
          >
            {Icon && (
              <Icon aria-hidden="true" size={18} className="shrink-0" />
            )}
            {!collapsed && item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className={`fixed inset-y-0 left-0 hidden border-r border-border bg-surface transition-all md:flex md:flex-col ${collapsed ? "w-20" : "w-64"}`}>
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!collapsed && <strong className="text-sm">Bangla Department Library</strong>}
          <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><ChevronLeft className={collapsed ? "rotate-180" : ""} size={18} /></button>
        </div>
        <div className="flex-1 p-3">{nav}</div>
      </aside>
      <Drawer open={mobileOpen} title="Navigation" onClose={() => setMobileOpen(false)}>
        {nav}
      </Drawer>
      <div className={collapsed ? "md:pl-20" : "md:pl-64"}>
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-surface px-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobileOpen(true)} className="md:hidden" aria-label="Open navigation"><Menu size={20} /></button>
            <span className="font-semibold">{role} Portal</span>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="hidden text-sm sm:inline">{userName} · {role}</span>
            <button type="button" onClick={() => signOut({ fetchOptions: { onSuccess: () => router.push("/sign-in") } })} aria-label="Sign out" className="rounded p-2 hover:bg-surface-muted"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
