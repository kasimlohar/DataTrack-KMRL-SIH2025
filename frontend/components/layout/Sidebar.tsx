"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { getAllowedRoutes } from "@/lib/rbac";
import {
  LayoutDashboard,
  Upload,
  Search,
  FileText,
  Shield,
  Settings,
  Users,
  BarChart3,
  MessageSquare
} from "lucide-react";

<<<<<<< HEAD
const navigationItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Upload Documents",
    href: "/upload",
    icon: Upload,
  },
  {
    title: "Search & Browse",
    href: "/search",
    icon: Search,
  },
  {
    title: "Compliance",
    href: "/compliance",
    icon: MessageSquare,
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    title: "AI Assistant",
    href: "/rag",
    icon: MessageSquare,
  },
  {
    title: "User Management",
    href: "/users",
    icon: Users,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
=======
// ✅ FIX: Match RBAC config paths exactly
const allNavigationItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Upload Documents", href: "/upload", icon: Upload },
  { title: "Search & Browse", href: "/search", icon: Search },
  { title: "Compliance", href: "/compliance", icon: Shield },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "User Management", href: "/users", icon: Users },
  { title: "Settings", href: "/settings", icon: Settings },
>>>>>>> fix/db-users
];

export function Sidebar() {
  const pathname = usePathname();
  const { role, loading } = useAuth();

  // ✅ Show loading state
  if (loading) {
    return (
      <aside className="hidden md:flex w-64 flex-col border-r bg-card">
        <div className="flex-1 overflow-auto py-4">
          <div className="px-4 text-sm text-muted-foreground">Loading...</div>
        </div>
      </aside>
    );
  }

  // ✅ Filter navigation based on user role
  const allowedRoutes = getAllowedRoutes(role || 'viewer');

  // ✅ FIX: Exact path matching
  const navigationItems = allNavigationItems.filter(item =>
    allowedRoutes.some(route => route.path === item.href)
  );

  console.log('🔍 Sidebar:', {
    role,
    allowedCount: allowedRoutes.length,
    visibleItems: navigationItems.length
  });

  return (
    <aside className="hidden md:flex w-64 flex-col border-r bg-card">
      <div className="flex-1 overflow-auto py-4">
        <nav className="grid gap-1 px-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent",
                  isActive
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.title}
              </Link>
            );
          })}
        </nav>

        {/* ✅ Debug info (remove in production) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="px-4 py-2 mt-4 text-xs text-muted-foreground border-t">
            Role: {role || 'none'} | Items: {navigationItems.length}
          </div>
        )}
      </div>
    </aside>
  );
}