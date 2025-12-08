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
  BarChart3
} from "lucide-react";

// Map icon names to components
const iconMap: Record<string, any> = {
  LayoutDashboard,
  Upload,
  Search,
  FileText,
  Shield,
  Settings,
  Users,
  BarChart3
};

const allNavigationItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Upload Documents", href: "/upload", icon: Upload },
  { title: "Search & Browse", href: "/search", icon: Search },
  { title: "Compliance", href: "/compliance", icon: Shield },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "User Management", href: "/users", icon: Users },
  { title: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { role } = useAuth();

  // ✅ Filter navigation based on user role
  const allowedRoutes = getAllowedRoutes(role || 'viewer');
  const navigationItems = allNavigationItems.filter(item =>
    allowedRoutes.some(route => item.href.startsWith(route.path))
  );

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('Sidebar - Current Role:', role);
    console.log('Sidebar - Allowed Routes:', allowedRoutes.map(r => r.path));
    console.log('Sidebar - Navigation Items:', navigationItems.map(n => n.title));
  }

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
      </div>
    </aside>
  );
}