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
  ChevronRight,
  MessageSquare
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
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    title: "User Management",
    href: "/users",
    icon: Users,
  },
  {
    title: "AI Chatbot",
    href: "/chatbot",
    icon: MessageSquare,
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
        "fixed left-0 top-16 h-[calc(100vh-4rem)] flex flex-col transition-all duration-300 ease-in-out overflow-hidden z-40 glass-card",
        isCollapsed ? "w-16" : "w-64"
      )}
      style={{
        borderRight: '1px solid rgba(109, 40, 217, 0.1)',
      }}
    >
      {/* Modern Toggle Button - Centered vertically on middle-right edge */}
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 z-50">
        <Button
          onClick={handleToggle}
          size="icon"
          variant="outline"
          className="h-10 w-10 rounded-xl shadow-lg backdrop-blur-sm hover:text-primary-foreground transition-all duration-300 hover:scale-105 group"
          style={{
            border: '2px solid rgba(109, 40, 217, 0.3)',
            background: 'rgba(109, 40, 217, 0.05)',
          }}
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
                  ? "font-semibold shadow-lg text-white"
                  : "text-muted-foreground hover:text-foreground",
                isCollapsed && "justify-center px-2"
              )}
              style={isActive ? {
                background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
                boxShadow: '0 0 20px rgba(109, 40, 217, 0.4)'
              } : {}}
              title={isCollapsed ? item.title : undefined}
            >
              <item.icon className={cn("h-5 w-5 shrink-0", isCollapsed && "h-5 w-5")} />
              {!isCollapsed && <span className="truncate">{item.title}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Settings at Bottom - Fixed position */}
      <div className="p-4" style={{ borderTop: '1px solid rgba(109, 40, 217, 0.1)' }}>
        <Link
          href={settingsItem.href}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
            pathname === settingsItem.href
              ? "font-semibold shadow-lg text-white"
              : "text-muted-foreground hover:text-foreground",
            isCollapsed && "justify-center px-2"
          )}
          style={pathname === settingsItem.href ? {
            background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
            boxShadow: '0 0 20px rgba(109, 40, 217, 0.4)'
          } : {}}
          title={isCollapsed ? settingsItem.title : undefined}
        >
          <settingsItem.icon className={cn("h-5 w-5 shrink-0", isCollapsed && "h-5 w-5")} />
          {!isCollapsed && <span className="truncate">{settingsItem.title}</span>}
        </Link>
      </div>
    </aside>
  );
};