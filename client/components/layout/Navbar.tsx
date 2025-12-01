"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Bell, LogOut, Settings, User, Search, Command, Sparkles, FileText, Calendar, Loader2, CornerDownLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";

export const Navbar = () => {
  const router = useRouter();
  const { theme, resolvedTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Mock documents for quick search
  const mockDocuments = [
    {
      id: "1",
      title: "Safety Compliance Report Q2 2024",
      type: "PDF",
      department: "Safety & Compliance",
      uploadDate: "2024-06-15",
      tags: ["safety", "compliance", "quarterly"],
    },
    {
      id: "2",
      title: "Metro Line Extension Proposal",
      type: "DOCX",
      department: "Engineering",
      uploadDate: "2024-06-10",
      tags: ["engineering", "proposal", "expansion"],
    },
    {
      id: "3",
      title: "Financial Statement Q1 2024",
      type: "XLSX",
      department: "Finance",
      uploadDate: "2024-04-30",
      tags: ["finance", "quarterly", "statement"],
    },
    {
      id: "4",
      title: "Employee Handbook 2024",
      type: "PDF",
      department: "HR",
      uploadDate: "2024-01-15",
      tags: ["hr", "handbook", "policies"],
    },
    {
      id: "5",
      title: "Maintenance Schedule June",
      type: "PDF",
      department: "Operations",
      uploadDate: "2024-05-28",
      tags: ["maintenance", "schedule", "operations"],
    },
  ];

  // Quick search function
  useEffect(() => {
    if (searchQuery.length > 0) {
      setIsSearching(true);
      const timer = setTimeout(() => {
        const results = mockDocuments.filter(doc => 
          doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doc.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
          doc.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        ).slice(0, 5);
        setSearchResults(results);
        setIsSearching(false);
        setShowResults(true);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
      setShowResults(false);
      setIsSearching(false);
    }
  }, [searchQuery]);

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDocumentClick = (docId: string) => {
    setShowResults(false);
    setSearchQuery("");
    router.push(`/document/${docId}`);
  };

  const handleViewAllResults = () => {
    setShowResults(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-20 backdrop-blur-xl px-6 flex items-center justify-between glass-card"
            style={{
              borderBottom: '1px solid rgba(109, 40, 217, 0.1)',
              boxShadow: '0 0 30px rgba(109, 40, 217, 0.1)'
            }}>
      {/* Left: Logo and Brand */}
      <div className="flex items-center gap-3 ml-8 cursor-pointer" onClick={() => router.push("/dashboard")}>
        <img 
          src={resolvedTheme === 'light' ? "/logos/Dark-logo.svg" : "/logos/logo.svg"}
          alt="DataTrack Logo" 
          className="h-12 w-12"
        />
        <div className="flex flex-col">
          <span className="text-xl font-bold leading-tight bg-gradient-to-b from-foreground to-muted-foreground bg-clip-text text-transparent">DataTrack</span>
          <span className="text-xs font-light text-muted-foreground leading-tight">for KMRL</span>
        </div>
      </div>

      {/* Center: Quick Search Bar - Hidden on mobile */}
      <div className="hidden md:flex items-center flex-1 justify-center px-8 max-w-2xl mx-auto">
        <div ref={searchRef} className="w-full relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors z-10" />
          {isSearching && (
            <Loader2 className="absolute right-12 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin z-10" />
          )}
          <Input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery && setShowResults(true)}
            placeholder="Quick search documents..." 
            className="w-full pl-10 pr-12 h-11 rounded-xl border-2 bg-muted/30 backdrop-blur-sm hover:bg-muted/50 focus:bg-background transition-all duration-200"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none inline-flex h-7 w-7 select-none items-center justify-center rounded-lg border bg-muted/80 text-muted-foreground">
            <CornerDownLeft className="h-3.5 w-3.5" />
          </div>

          {/* Quick Search Results Dropdown */}
          {showResults && searchResults.length > 0 && (
            <div className="absolute top-full mt-2 w-full bg-background border-2 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-3 border-b bg-muted/30">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Quick Results ({searchResults.length})
                </p>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {searchResults.map((doc, index) => (
                  <div
                    key={doc.id}
                    onClick={() => handleDocumentClick(doc.id)}
                    className="flex items-start gap-3 p-4 hover:bg-muted/50 cursor-pointer transition-all border-b last:border-b-0 group"
                  >
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-white">
                        {doc.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs rounded-lg">
                          {doc.type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{doc.department}</span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{doc.uploadDate}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-muted/30 border-t">
                <Button
                  variant="ghost"
                  className="w-full rounded-lg font-semibold text-sm h-9 hover:bg-primary/10 hover:text-primary"
                  onClick={handleViewAllResults}
                >
                  View All Results for "{searchQuery}"
                </Button>
              </div>
            </div>
          )}

          {/* No Results */}
          {showResults && searchResults.length === 0 && searchQuery && !isSearching && (
            <div className="absolute top-full mt-2 w-full bg-background border-2 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-8 text-center">
                <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm font-semibold mb-1">No documents found</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Try different keywords or browse all documents
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => router.push("/search")}
                >
                  Go to Advanced Search
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Actions */}

      <div className="flex items-center gap-4">
        {/* Search Button - Mobile only */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="md:hidden h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all"
          onClick={() => router.push("/search")}
        >
          <Search className="h-4 w-4" />
        </Button>

        {/* Theme Toggle - Enhanced */}
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        
        {/* Premium Notifications Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="relative h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all group"
            >
              <Bell className="h-4 w-4 group-hover:scale-110 transition-transform" />
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-[10px] flex items-center justify-center font-bold shadow-lg animate-pulse"
              >
                3
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-96 rounded-2xl p-0 overflow-hidden border"
                               style={{
                                 borderColor: 'hsl(var(--border))',
                                 background: 'hsl(var(--popover))',
                                 boxShadow: '0 8px 32px hsl(var(--foreground) / 0.1)'
                               }}>
            <div className="p-4" style={{ borderBottom: '1px solid rgba(109, 40, 217, 0.1)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center"
                       style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)' }}>
                    <Bell className="h-4 w-4 text-white" />
                  </div>
                  <h3 className="font-bold text-lg">Notifications</h3>
                </div>
                <Badge className="rounded-lg font-semibold text-white border-0"
                       style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)' }}>3 New</Badge>
              </div>
            </div>
            
            <div className="max-h-[400px] overflow-y-auto">
              <DropdownMenuItem className="flex gap-3 p-4 cursor-pointer transition-all rounded-xl m-2"
                                style={{ borderBottom: '1px solid rgba(109, 40, 217, 0.05)' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(109, 40, 217, 0.05)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
                     style={{ background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)' }}>
                  <Sparkles className="h-5 w-5 text-green-500" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-sm">Document Processing Complete</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">Invoice_2024_001.pdf has been successfully processed and classified</p>
                  <p className="text-xs font-medium" style={{ color: '#6D28D9' }}>2 minutes ago</p>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem className="flex gap-3 p-4 cursor-pointer transition-all rounded-xl m-2"
                                style={{ borderBottom: '1px solid rgba(109, 40, 217, 0.05)' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(109, 40, 217, 0.05)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
                     style={{ background: 'linear-gradient(135deg, rgba(109, 40, 217, 0.1) 0%, rgba(109, 40, 217, 0.05) 100%)' }}>
                  <User className="h-5 w-5 text-violet-500" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-sm">New Document Uploaded</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">Safety_Report_Q4.pdf uploaded by John Doe</p>
                  <p className="text-xs font-medium" style={{ color: '#6D28D9' }}>15 minutes ago</p>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem className="flex gap-3 p-4 cursor-pointer transition-all rounded-xl m-2"
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(109, 40, 217, 0.05)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
                     style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)' }}>
                  <Bell className="h-5 w-5 text-amber-500" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-sm">System Alert</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">High volume of documents detected. Consider reviewing processing queue</p>
                  <p className="text-xs font-medium" style={{ color: '#6D28D9' }}>1 hour ago</p>
                </div>
              </DropdownMenuItem>
            </div>

            <div className="p-3" style={{ borderTop: '1px solid rgba(109, 40, 217, 0.1)' }}>
              <Button variant="ghost" className="w-full rounded-xl font-semibold text-sm h-9 transition-all"
                      style={{ color: '#6D28D9' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(109, 40, 217, 0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                      }}>
                View All Notifications
              </Button>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Premium User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-10 w-10 rounded-xl hover:bg-primary/10 transition-all group p-0"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <User className="h-5 w-5" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 rounded-2xl p-2 border"
                               style={{
                                 borderColor: 'hsl(var(--border))',
                                 background: 'hsl(var(--popover))',
                                 boxShadow: '0 8px 32px hsl(var(--foreground) / 0.1)'
                               }}>
            <DropdownMenuLabel className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg"
                     style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)' }}>
                  <User className="h-7 w-7" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-base">Admin User</p>
                  <p className="text-xs text-muted-foreground">admin@kmrl.gov.in</p>
                  <Badge className="mt-1 text-xs border-0 text-white"
                         style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)' }}>Administrator</Badge>
                </div>
              </div>
            </DropdownMenuLabel>
            <div style={{ borderTop: '1px solid rgba(109, 40, 217, 0.1)', margin: '0 8px' }} />
            <DropdownMenuItem 
              onClick={() => router.push("/profile")}
              className="rounded-xl p-3 cursor-pointer transition-all m-1 text-white"
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(109, 40, 217, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <User className="h-4 w-4 mr-3" />
              <span className="font-medium">My Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => router.push("/settings")}
              className="rounded-xl p-3 cursor-pointer transition-all m-1 text-white"
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(109, 40, 217, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <Settings className="h-4 w-4 mr-3" />
              <span className="font-medium">Settings</span>
            </DropdownMenuItem>
            <div style={{ borderTop: '1px solid rgba(109, 40, 217, 0.1)', margin: '8px' }} />
            <DropdownMenuItem 
              onClick={() => router.push("/login")}
              className="rounded-xl p-3 cursor-pointer transition-all text-destructive m-1"
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <LogOut className="h-4 w-4 mr-3" />
              <span className="font-medium">Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};