"use client";

import { NotificationCenter } from "@/components/notification-center";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
<<<<<<< HEAD
import { Logo } from "@/components/ui/logo";
import { useAuth } from "@/contexts/auth-context";
import { getRoleDisplayName, getRoleBadgeColor } from "@/lib/rbac";
import { LogOut, Settings, User } from "lucide-react";
=======
import { Bell, LogOut, Settings, User } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { getRoleDisplayName, getRoleBadgeColor } from "@/lib/rbac";
>>>>>>> 8021adbe96ba6b2bbbd681cc952a4eae3f626b52
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export const Navbar = () => {
  const router = useRouter();
  const { user, role, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
      toast.success("Logged out successfully");
      router.push('/login');
    } catch (error) {
      console.error('Failed to sign out:', error);
      toast.error("Failed to log out");
    }
  };

  const userInitials = user?.email?.substring(0, 2).toUpperCase() || "U";
  const userEmail = user?.email || "User";

  return (
    <header className="h-20 border-b bg-card px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <Logo variant="icon" size="small" />
          <span className="text-xl font-bold text-primary">DataTrack</span>
        </div>
        {/* ✅ Show role badge */}
        {role && (
          <Badge variant={getRoleBadgeColor(role) as any} className="text-xs">
            {getRoleDisplayName(role)}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-4">
        <NotificationCenter />
        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="flex flex-col space-y-1 p-2">
              <p className="text-sm font-medium">{userEmail}</p>
              {role && (
                <p className="text-xs text-muted-foreground">
                  {getRoleDisplayName(role)}
                </p>
              )}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}>
              <User className="h-4 w-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
