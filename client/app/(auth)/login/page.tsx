"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/auth-context";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Shield, Sparkles, User, UserPlus } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [signupData, setSignupData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Use real authentication
      await login(credentials.username, credentials.password);
      // Navigation handled by auth context
    } catch (error: any) {
      // Error toast handled by auth context
      toast.error(error.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate password match
    if (signupData.password !== signupData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    // Validate password strength
    if (signupData.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);

    try {
      // Extract role and department from the role value (format: "ROLE:DEPARTMENT")
      const [role, department] = signupData.role.split(':');

      // Call registration API
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: signupData.email,
          password: signupData.password,
          name: signupData.fullName,
          department: department || 'OPERATIONS',
          role: role || 'STAFF',
        }),
      }); const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Registration failed');
      }

      toast.success('Account created successfully! Please sign in.');

      // Switch to login tab and pre-fill email
      setCredentials({ username: signupData.email, password: '' });

      // Reset signup form
      setSignupData({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: ''
      });

      // Switch to login tab programmatically
      const loginTab = document.querySelector('[value="login"]') as HTMLButtonElement;
      loginTab?.click();

    } catch (error: any) {
      console.error('Signup error:', error);
      toast.error(error.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (email: string, password: string = "Admin@123") => {
    setCredentials({ username: email, password });
    setIsLoading(true);

    try {
      await login(email, password);
      // Navigation handled by auth context
    } catch (error: any) {
      toast.error(error.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left Side - Branding */}
        <div className="hidden lg:flex flex-col justify-center space-y-8 p-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center ring-2 ring-primary/20">
                <Image
                  src="/logos/datatrack-icon.png"
                  alt="DataTrack Logo"
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                  DataTrack
                </h1>
                <p className="text-sm text-muted-foreground">By KMRL</p>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-3xl font-bold leading-tight">
                Intelligent Document Management System
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                Streamline your document workflows with AI-powered classification,
                automated compliance checks, and advanced knowledge management.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="space-y-2 p-4 rounded-xl bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2 text-primary">
                  <Shield className="h-5 w-5" />
                  <span className="font-semibold">Secure</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Enterprise-grade security with role-based access control
                </p>
              </div>
              <div className="space-y-2 p-4 rounded-xl bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2 text-primary">
                  <Sparkles className="h-5 w-5" />
                  <span className="font-semibold">AI-Powered</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Smart classification and intelligent search capabilities
                </p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              © 2025 Kochi Metro Rail Limited. All rights reserved.
            </p>
          </div>
        </div>

        {/* Right Side - Auth Form */}
        <Card className="w-full shadow-2xl border-border/50 backdrop-blur-sm bg-card/95">
          <CardHeader className="space-y-4 pb-6">
            {/* Mobile Logo */}
            <div className="lg:hidden flex justify-center mb-2">
              <div className="relative w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center ring-2 ring-primary/20">
                <Image
                  src="/logos/datatrack-icon.png"
                  alt="DataTrack Logo"
                  width={36}
                  height={36}
                  className="object-contain"
                />
              </div>
            </div>

            <div className="space-y-2 text-center lg:text-left">
              <CardTitle className="text-3xl font-bold tracking-tight">
                Welcome to DataTrack
              </CardTitle>
              <CardDescription className="text-base">
                Sign in to your account or create a new one
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 h-12 p-1 bg-muted/50 rounded-xl mb-6">
                <TabsTrigger
                  value="login"
                  className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all"
                >
                  <User className="h-4 w-4 mr-2" />
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign Up
                </TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login" className="space-y-5 mt-0">
                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-sm font-medium">
                      Email Address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="username"
                        type="text"
                        placeholder="your.email@kmrl.gov.in"
                        value={credentials.username}
                        onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                        className="pl-10 h-12 shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-sm font-medium">
                        Password
                      </Label>
                      <Button
                        type="button"
                        variant="link"
                        className="text-xs text-primary hover:underline p-0 h-auto"
                      >
                        Forgot password?
                      </Button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={credentials.password}
                        onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                        className="pl-10 pr-10 h-12 shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 hover:bg-muted"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-12 text-base font-medium shadow-lg hover:shadow-xl transition-all group"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="animate-pulse">Signing in...</span>
                      </>
                    ) : (
                      <>
                        <Shield className="h-4 w-4 mr-2" />
                        Sign In
                        <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </Button>
                </form>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-3 text-muted-foreground font-medium">
                      Quick Access
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full h-11 justify-start text-sm hover:bg-muted/50 hover:border-primary/30 transition-all group"
                    onClick={() => quickLogin("demo@kmrl.com", "Demo123456!")}
                    disabled={isLoading}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <Shield className="h-4 w-4 text-primary" />
                        </div>
                        demo@kmrl.com
                      </span>
                      <Badge variant="secondary" className="text-xs">Demo User</Badge>
                    </div>
                  </Button>
                </div>
              </TabsContent>

              {/* Signup Tab */}
              <TabsContent value="signup" className="space-y-5 mt-0">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm font-medium">
                      Full Name
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="fullName"
                        type="text"
                        placeholder="John Doe"
                        value={signupData.fullName}
                        onChange={(e) => setSignupData({ ...signupData, fullName: e.target.value })}
                        className="pl-10 h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">
                      Email Address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="your.email@kmrl.gov.in"
                        value={signupData.email}
                        onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                        className="pl-10 h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-sm font-medium">
                      Role & Department
                    </Label>
                    <Select
                      value={signupData.role}
                      onValueChange={(value) => setSignupData({ ...signupData, role: value })}
                    >
                      <SelectTrigger className="h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <SelectValue placeholder="Select your role and department" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        <SelectItem value="STAFF:OPERATIONS">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - Operations</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:ENGINEERING">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - Engineering</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:MAINTENANCE">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - Maintenance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:SAFETY">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - Safety</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:FINANCE">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - Finance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:HR">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - HR</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="STAFF:IT">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Staff - IT</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="ENGINEER:ENGINEERING">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-green-500" />
                            <span>Engineer - Engineering</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="ENGINEER:MAINTENANCE">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-green-500" />
                            <span>Engineer - Maintenance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="ENGINEER:OPERATIONS">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-green-500" />
                            <span>Engineer - Operations</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="OFFICER:SAFETY">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-orange-500" />
                            <span>Officer - Safety</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="OFFICER:FINANCE">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-orange-500" />
                            <span>Officer - Finance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="OFFICER:HR">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-orange-500" />
                            <span>Officer - HR</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="SUPERVISOR:OPERATIONS">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-purple-500" />
                            <span>Supervisor - Operations</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="SUPERVISOR:ENGINEERING">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-purple-500" />
                            <span>Supervisor - Engineering</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="SUPERVISOR:MAINTENANCE">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-purple-500" />
                            <span>Supervisor - Maintenance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MANAGER:OPERATIONS">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <span>Manager - Operations</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MANAGER:ENGINEERING">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <span>Manager - Engineering</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MANAGER:SAFETY">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <span>Manager - Safety</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MANAGER:FINANCE">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <span>Manager - Finance</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MANAGER:HR">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <span>Manager - HR</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signupPassword" className="text-sm font-medium">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signupPassword"
                        type={showSignupPassword ? "text" : "password"}
                        placeholder="Create a strong password"
                        value={signupData.password}
                        onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                        className="pl-10 pr-10 h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 hover:bg-muted"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                      >
                        {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm font-medium">
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="confirmPassword"
                        type={showSignupPassword ? "text" : "password"}
                        placeholder="Re-enter your password"
                        value={signupData.confirmPassword}
                        onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                        className="pl-10 pr-10 h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-12 text-base font-medium shadow-lg hover:shadow-xl transition-all group mt-6"
                    disabled={isLoading || !signupData.role}
                  >
                    {isLoading ? (
                      <>
                        <span className="animate-pulse">Creating account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Create Account
                        <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </Button>
                </form>

                <div className="text-center text-xs text-muted-foreground pt-4">
                  By signing up, you agree to our Terms of Service and Privacy Policy
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
