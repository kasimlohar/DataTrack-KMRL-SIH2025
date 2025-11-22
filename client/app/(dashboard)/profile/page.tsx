"use client";

import { useState } from "react";
import { Camera, User, Shield, Bell, Clock, Edit2, Upload, Download, Trash2, Eye, EyeOff, Key, Smartphone, Globe, Save, X, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";

export default function UserProfilePage() {
  const [activeTab, setActiveTab] = useState("personal");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  
  // Mock user data
  const [userData, setUserData] = useState({
    name: "Dr. Sarah Johnson",
    title: "Senior Research Manager",
    role: "Manager",
    email: "sarah.johnson@kmrl.gov.in",
    phone: "+91 9876543210",
    bio: "Experienced research manager with over 10 years in marine research and data analysis. Specializes in compliance monitoring and environmental data processing.",
    employeeId: "KMRL-2019-0142",
    department: "Marine Research",
    manager: "Dr. Rajesh Kumar",
    lastLogin: "2024-01-15 09:32 AM",
    status: "Active"
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    documentProcessing: true,
    complianceDeadlines: true,
    systemAlerts: false,
    weeklyReports: true,
    smsAlerts: false,
    pushNotifications: true,
    notificationFrequency: [60] // minutes
  });

  // Mock data for tables
  const activeSessions = [
    { id: 1, device: "Chrome - Windows", location: "Kochi, Kerala", loginTime: "2024-01-15 09:32 AM", current: true },
    { id: 2, device: "Mobile App - Android", location: "Kochi, Kerala", loginTime: "2024-01-14 06:45 PM", current: false },
    { id: 3, device: "Firefox - Windows", location: "Thiruvananthapuram, Kerala", loginTime: "2024-01-12 02:15 PM", current: false }
  ];

  const activityHistory = [
    { id: 1, action: "Document Upload", details: "Environmental_Report_2024.pdf", timestamp: "2024-01-15 08:30 AM", location: "192.168.1.100" },
    { id: 2, action: "Login", details: "Successful login", timestamp: "2024-01-15 08:15 AM", location: "192.168.1.100" },
    { id: 3, action: "Document Access", details: "Compliance_Checklist.xlsx", timestamp: "2024-01-14 04:22 PM", location: "192.168.1.100" },
    { id: 4, action: "Profile Update", details: "Updated phone number", timestamp: "2024-01-14 02:10 PM", location: "192.168.1.100" },
    { id: 5, action: "Document Download", details: "Research_Data_Q4.csv", timestamp: "2024-01-12 11:45 AM", location: "192.168.1.100" }
  ];

  const getRoleBadgeColor = (role: string) => {
    const colors = {
      Admin: "bg-destructive text-destructive-foreground",
      Manager: "bg-primary text-primary-foreground", 
      Engineer: "bg-warning text-warning-foreground",
      Officer: "bg-info text-info-foreground",
      Clerk: "bg-secondary text-secondary-foreground"
    };
    return colors[role as keyof typeof colors] || "bg-muted text-muted-foreground";
  };

  const handleSaveProfile = () => {
    setIsEditingProfile(false);
    toast({
      title: "Profile updated",
      description: "Your profile has been successfully updated.",
    });
  };

  const handlePasswordUpdate = () => {
    toast({
      title: "Password updated",
      description: "Your password has been successfully changed.",
    });
  };

  const toggleTwoFactor = () => {
    setTwoFactorEnabled(!twoFactorEnabled);
    toast({
      title: twoFactorEnabled ? "2FA disabled" : "2FA enabled",
      description: twoFactorEnabled ? "Two-factor authentication has been disabled." : "Two-factor authentication has been enabled.",
    });
  };

  const handleRevokeSession = (sessionId: number) => {
    toast({
      title: "Session revoked",
      description: "The selected session has been terminated.",
    });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Premium Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Profile Settings
          </h1>
          <p className="text-muted-foreground text-lg">Manage your account settings and preferences</p>
        </div>
        <div className="flex gap-3">
          {isEditingProfile ? (
            <>
              <Button variant="outline" size="lg" onClick={() => setIsEditingProfile(false)} className="shadow-sm hover:shadow-md transition-shadow">
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSaveProfile} size="lg" className="shadow-lg hover:shadow-xl transition-all">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </>
          ) : (
            <Button onClick={() => setIsEditingProfile(true)} size="lg" className="shadow-lg hover:shadow-xl transition-all">
              <Edit2 className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-lg h-12 p-1 bg-muted/30 shadow-sm">
          <TabsTrigger value="personal" className="data-[state=active]:shadow-md">Personal</TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:shadow-md">Security</TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:shadow-md">Notifications</TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:shadow-md">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-6 mt-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Premium Profile Card */}
            <Card className="lg:col-span-2 shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <div>
                  <CardTitle className="flex items-center gap-2.5 text-xl font-bold">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    Personal Information
                  </CardTitle>
                  <CardDescription className="text-base mt-2">
                    Update your personal details and job information
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Premium Avatar Section */}
                <div className="flex items-center gap-6 p-5 rounded-xl bg-gradient-to-r from-muted/30 to-transparent">
                  <div className="relative">
                    <Avatar className="h-24 w-24 shadow-lg ring-4 ring-background">
                      <AvatarImage src="/api/placeholder/96/96" alt={userData.name} />
                      <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                        {userData.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    {isEditingProfile && (
                      <Button
                        size="sm"
                        variant="default"
                        className="absolute -bottom-2 -right-2 h-10 w-10 rounded-full p-0 shadow-lg"
                      >
                        <Camera className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">{userData.name}</h3>
                    <p className="text-muted-foreground font-medium">{userData.title}</p>
                    <Badge className={`${getRoleBadgeColor(userData.role)} shadow-sm font-semibold`}>
                      {userData.role}
                    </Badge>
                  </div>
                </div>

                <Separator className="my-6" />

                {/* Premium Form Fields */}
                <div className="grid gap-5">
                  <div className="grid grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="name" className="font-semibold text-sm mb-2 block">Full Name</Label>
                      <Input
                        id="name"
                        value={userData.name}
                        disabled={!isEditingProfile}
                        onChange={(e) => setUserData({...userData, name: e.target.value})}
                        className="h-11 shadow-sm hover:shadow-md transition-shadow"
                      />
                    </div>
                    <div>
                      <Label htmlFor="employeeId" className="font-semibold text-sm mb-2 block">Employee ID</Label>
                      <Input
                        id="employeeId"
                        value={userData.employeeId}
                        disabled
                        className="bg-muted/50 h-11 shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="email" className="font-semibold text-sm mb-2 block">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={userData.email}
                        disabled={!isEditingProfile}
                        onChange={(e) => setUserData({...userData, email: e.target.value})}
                        className="h-11 shadow-sm hover:shadow-md transition-shadow"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone" className="font-semibold text-sm mb-2 block">Phone</Label>
                      <Input
                        id="phone"
                        value={userData.phone}
                        disabled={!isEditingProfile}
                        onChange={(e) => setUserData({...userData, phone: e.target.value})}
                        className="h-11 shadow-sm hover:shadow-md transition-shadow"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="department" className="font-semibold text-sm mb-2 block">Department</Label>
                      <Input
                        id="department"
                        value={userData.department}
                        disabled
                        className="bg-muted/50 h-11 shadow-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="manager" className="font-semibold text-sm mb-2 block">Reporting Manager</Label>
                      <Input
                        id="manager"
                        value={userData.manager}
                        disabled
                        className="bg-muted/50 h-11 shadow-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="bio" className="font-semibold text-sm mb-2 block">Bio</Label>
                    <Textarea
                      id="bio"
                      value={userData.bio}
                      disabled={!isEditingProfile}
                      onChange={(e) => setUserData({...userData, bio: e.target.value})}
                      rows={4}
                      className="shadow-sm hover:shadow-md transition-shadow resize-none"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Premium Quick Stats */}
            <div className="space-y-6">
              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all bg-gradient-to-br from-background to-muted/20">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-bold">Account Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Status</span>
                      <Badge variant="default" className="shadow-sm font-bold">{userData.status}</Badge>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Last Login</span>
                      <span className="text-sm font-bold">{userData.lastLogin}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Member Since</span>
                      <span className="text-sm font-bold">Jan 2019</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all bg-gradient-to-br from-background to-muted/20">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-bold">Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Uploaded</span>
                      <span className="font-bold text-primary text-lg">247</span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Processed</span>
                      <span className="font-bold text-success text-lg">189</span>
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 border border-border/50">
                      <span className="text-sm text-muted-foreground font-medium">Shared</span>
                      <span className="font-bold text-lg">45</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Password Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Password & Security
                </CardTitle>
                <CardDescription>
                  Update your password and security settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter current password"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Enter new password"
                  />
                  <div className="mt-2">
                    <div className="flex justify-between text-sm">
                      <span>Password strength</span>
                      <span>Medium</span>
                    </div>
                    <Progress value={65} className="mt-1" />
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="Confirm new password"
                  />
                </div>

                <Button onClick={handlePasswordUpdate} className="w-full">
                  <Key className="h-4 w-4 mr-2" />
                  Update Password
                </Button>
              </CardContent>
            </Card>

            {/* Two-Factor Authentication */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5" />
                  Two-Factor Authentication
                </CardTitle>
                <CardDescription>
                  Add an extra layer of security to your account
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">SMS Authentication</p>
                    <p className="text-sm text-muted-foreground">
                      Receive codes via SMS
                    </p>
                  </div>
                  <Switch
                    checked={twoFactorEnabled}
                    onCheckedChange={toggleTwoFactor}
                  />
                </div>

                {twoFactorEnabled && (
                  <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                    <p className="text-sm font-medium">Backup Codes</p>
                    <p className="text-sm text-muted-foreground">
                      Generate backup codes in case you lose access to your phone
                    </p>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      Generate Codes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Active Sessions */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Active Sessions
                </CardTitle>
                <CardDescription>
                  Manage your active login sessions across devices
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Device</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Login Time</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeSessions.map((session) => (
                      <TableRow key={session.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {session.device}
                            {session.current && (
                              <Badge variant="outline" className="text-xs">
                                Current
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{session.location}</TableCell>
                        <TableCell>{session.loginTime}</TableCell>
                        <TableCell className="text-right">
                          {!session.current && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRevokeSession(session.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Choose how you want to be notified about important events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.emailNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        emailNotifications: checked
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Document Processing</p>
                    <p className="text-sm text-muted-foreground">
                      Alerts when documents are processed
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.documentProcessing}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        documentProcessing: checked
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Compliance Deadlines</p>
                    <p className="text-sm text-muted-foreground">
                      Reminders for upcoming deadlines
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.complianceDeadlines}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        complianceDeadlines: checked
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">System Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Critical system notifications
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.systemAlerts}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        systemAlerts: checked
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Weekly Reports</p>
                    <p className="text-sm text-muted-foreground">
                      Weekly summary reports
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.weeklyReports}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        weeklyReports: checked
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">SMS Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Urgent notifications via SMS
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings.smsAlerts}
                    onCheckedChange={(checked) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        smsAlerts: checked
                      })
                    }
                  />
                </div>
              </div>

              <Separator />

              <div>
                <Label>Notification Frequency</Label>
                <p className="text-sm text-muted-foreground mb-3">
                  How often should we send you notifications? (in minutes)
                </p>
                <Slider
                  value={notificationSettings.notificationFrequency}
                  onValueChange={(value) =>
                    setNotificationSettings({
                      ...notificationSettings,
                      notificationFrequency: value
                    })
                  }
                  max={240}
                  min={15}
                  step={15}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground mt-2">
                  <span>15 min</span>
                  <span>{notificationSettings.notificationFrequency[0]} minutes</span>
                  <span>4 hours</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
                <CardDescription>
                  Your recent actions and system events
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>IP Address</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activityHistory.map((activity) => (
                      <TableRow key={activity.id}>
                        <TableCell className="font-medium">{activity.action}</TableCell>
                        <TableCell>{activity.details}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {activity.timestamp}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {activity.location}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Activity Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Documents Uploaded</span>
                      <span className="font-medium">12</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Logins This Week</span>
                      <span className="font-medium">8</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Downloads</span>
                      <span className="font-medium">24</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Security Events</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Password Changes</span>
                      <span className="font-medium">2</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Failed Logins</span>
                      <span className="font-medium">0</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Security Alerts</span>
                      <span className="font-medium">1</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
