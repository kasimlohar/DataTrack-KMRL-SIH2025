"use client";

import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export const Navbar = () => {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { t } = useLanguage();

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
    <header className="h-20 border-b border-border dark:border-neutral-800 bg-background dark:bg-neutral-950/95 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-50 shadow-sm dark:shadow-neutral-900/50">
      <div className="flex items-center gap-4">
        {/* Logo + Text */}
        <div className="flex items-center gap-3">
          <Image
            src="/images/Dark-logo.svg"
            alt="DataTrack Logo"
            width={32}
            height={32}
            className="h-16 w-16"
            priority
          />
          <div className="flex flex-col">
            <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-gray-900 via-gray-700 to-gray-500 dark:from-gray-100 dark:via-gray-300 dark:to-gray-500 bg-clip-text text-transparent">{t('brand.name')}</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">{t('brand.tagline')}</span>
          </div>
        </div>
        {/* ✅ Show role badge */}
        {role && (
          <Badge variant={getRoleBadgeColor(role) as any} className="text-xs">
            {getRoleDisplayName(role)}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Language Toggle */}
        <LanguageToggle />

        {/* Theme Toggle */}
        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-3 px-3 py-2 h-auto hover:bg-muted/80 rounded-xl">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-primary/60 text-primary-foreground flex items-center justify-center text-sm font-semibold shadow-md shadow-primary/25">
                {user?.name?.substring(0, 2).toUpperCase() || 'U'}
              </div>
              <div className="hidden md:flex flex-col items-start">
                <span className="text-sm font-medium">{user?.name || 'User'}</span>
                <span className="text-xs text-muted-foreground">{user?.email}</span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground hidden md:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 p-2">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user?.name || 'User'}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")} className="cursor-pointer rounded-lg">
              <User className="h-4 w-4 mr-3 text-muted-foreground" />
              {t('user.profile')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")} className="cursor-pointer rounded-lg">
              <Settings className="h-4 w-4 mr-3 text-muted-foreground" />
              {t('user.settings')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer rounded-lg text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/50">
              <LogOut className="h-4 w-4 mr-3" />
              {t('user.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
