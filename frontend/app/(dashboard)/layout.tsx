"use client";

import { AuthGuard } from "@/components/auth/auth-guard";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { NotificationProvider } from "@/components/notification-provider";
import { useAuth } from "@/contexts/auth-context";
import { useSSE } from "@/hooks/use-sse";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";

// SSE Provider component
function SSEProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  // Initialize SSE connection when user is available
  const { isConnected, error } = useSSE({
    autoConnect: true,
    showToasts: true,
    handlers: {
      onConnectionEstablished: (data) => {
        // Real-time notifications connected
      },
      onError: (err) => {
        console.error('SSE Connection Error:', err);
      }
    }
  });

  useEffect(() => {
    // User logged in
  }, [user]);

  useEffect(() => {
    if (error) {
      console.error('SSE connection error:', error);
    }
  }, [isConnected, error]);

  return <>{children}</>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <AuthGuard>
      <QueryClientProvider client={queryClient}>
        <NotificationProvider>
          <SSEProvider>
            <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 dark:from-black dark:via-neutral-950 dark:to-black">
              <Navbar onMobileMenuToggle={() => setIsMobileSidebarOpen(true)} />
              <div className="flex">
                <Sidebar 
                  isCollapsed={isSidebarCollapsed}
                  onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  isMobileOpen={isMobileSidebarOpen}
                  onMobileClose={() => setIsMobileSidebarOpen(false)}
                />
                <main className="flex-1 p-8 overflow-auto bg-background/30 dark:bg-black/20">
                  <div className="max-w-7xl mx-auto">
                    {children}
                  </div>
                </main>
              </div>
            </div>
          </SSEProvider>
        </NotificationProvider>
      </QueryClientProvider>
    </AuthGuard>
  );
}
