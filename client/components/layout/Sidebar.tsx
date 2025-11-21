"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Upload, 
  Search, 
  FileText, 
  Shield, 
  Settings,
  Users,
  BarChart3,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

// Main navigation items (excluding settings)
const mainNavigationItems = [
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
    icon: Shield,
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    title: "User Management",
    href: "/users",
    icon: Users,
  },
];

// Settings at the bottom
const settingsItem = {
  title: "Settings",
  href: "/settings",
  icon: Settings,
};

export const Sidebar = () => {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Update CSS variable when sidebar state changes
  const handleToggle = () => {
    setIsCollapsed(!isCollapsed);
    // Update the margin for the main content
    if (typeof document !== 'undefined') {
      const main = document.querySelector('main');
      if (main) {
        main.style.marginLeft = !isCollapsed ? '4rem' : '16rem';
      }
    }
  };

  return (
    <aside 
      className={cn(
        "fixed left-0 top-16 border-r bg-card h-[calc(100vh-4rem)] flex flex-col transition-all duration-300 ease-in-out overflow-hidden z-40",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Modern Toggle Button - Centered vertically on middle-right edge */}
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 z-50">
        <Button
          onClick={handleToggle}
          size="icon"
          variant="outline"
          className="h-10 w-10 rounded-xl border-2 border-border/50 shadow-lg bg-background/95 backdrop-blur-sm hover:bg-primary hover:text-primary-foreground hover:border-primary/50 transition-all duration-300 hover:scale-105 group"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-5 w-5 transition-transform group-hover:scale-110" />
          ) : (
            <ChevronLeft className="h-5 w-5 transition-transform group-hover:scale-110" />
          )}
        </Button>
      </div>

      {/* Main Navigation - Scrollable if needed but contained */}
      <nav className="flex-1 p-4 pt-8 space-y-2 overflow-y-auto scrollbar-hide">
        {mainNavigationItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
                isActive
                  ? "bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                isCollapsed && "justify-center px-2"
              )}
              title={isCollapsed ? item.title : undefined}
            >
              <item.icon className={cn("h-5 w-5 shrink-0", isCollapsed && "h-5 w-5")} />
              {!isCollapsed && <span className="truncate">{item.title}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Settings at Bottom - Fixed position */}
      <div className="p-4 border-t bg-muted/30">
        <Link
          href={settingsItem.href}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
            pathname === settingsItem.href
              ? "bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
            isCollapsed && "justify-center px-2"
          )}
          title={isCollapsed ? settingsItem.title : undefined}
        >
          <settingsItem.icon className={cn("h-5 w-5 shrink-0", isCollapsed && "h-5 w-5")} />
          {!isCollapsed && <span className="truncate">{settingsItem.title}</span>}
        </Link>
      </div>
    </aside>
  );
};