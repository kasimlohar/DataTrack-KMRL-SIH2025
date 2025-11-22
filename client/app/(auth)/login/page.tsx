"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, Shield, Lock, Mail, ArrowRight, Sparkles, User, UserPlus } from "lucide-react";
import Image from "next/image";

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

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Demo login - in real app, validate against backend
    setTimeout(() => {
      router.push("/dashboard");
    }, 500);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Demo signup - in real app, validate and create account
    setTimeout(() => {
      router.push("/dashboard");
    }, 500);
  };

  const quickLogin = (email: string) => {
    setCredentials({ username: email, password: "demo123" });
    setIsLoading(true);
    setTimeout(() => {
      router.push("/dashboard");
    }, 500);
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
                onClick={() => quickLogin("admin@kmrl.gov.in")}
                disabled={isLoading}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Shield className="h-4 w-4 text-primary" />
                    </div>
                    admin@kmrl.gov.in
                  </span>
                  <Badge variant="secondary" className="text-xs">Admin</Badge>
                </div>
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="w-full h-11 justify-start text-sm hover:bg-muted/50 hover:border-primary/30 transition-all group" 
                onClick={() => quickLogin("engineer@kmrl.gov.in")}
                disabled={isLoading}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <Mail className="h-4 w-4 text-blue-600" />
                    </div>
                    engineer@kmrl.gov.in
                  </span>
                  <Badge variant="outline" className="text-xs">Engineer</Badge>
                </div>
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="w-full h-11 justify-start text-sm hover:bg-muted/50 hover:border-primary/30 transition-all group" 
                onClick={() => quickLogin("safety@kmrl.gov.in")}
                disabled={isLoading}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center">
                      <Shield className="h-4 w-4 text-orange-600" />
                    </div>
                    safety@kmrl.gov.in
                  </span>
                  <Badge variant="outline" className="text-xs">Safety</Badge>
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
                      Role
                    </Label>
                    <Select 
                      value={signupData.role} 
                      onValueChange={(value) => setSignupData({ ...signupData, role: value })}
                    >
                      <SelectTrigger className="h-12 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-primary" />
                            <span>Admin</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="manager">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Manager</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="engineer">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-green-500" />
                            <span>Engineer</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="user">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span>User</span>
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
