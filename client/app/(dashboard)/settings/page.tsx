"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { 
  Settings as SettingsIcon,
  Bell,
  Shield,
  Zap,
  Brain,
  HardDrive,
  Globe,
  Clock,
  Key,
  Mail,
  MessageSquare,
  Database,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Copy,
  RefreshCw,
  Eye,
  EyeOff,
  GripVertical,
  Download,
  Save,
  User,
  CreditCard,
  FileText,
  Smartphone,
  Monitor,
  Info,
  Sparkles,
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const { toast } = useToast();
  
  // General Settings State
  const [generalSettings, setGeneralSettings] = useState({
    organizationName: "Kochi Metro Rail Limited",
    timezone: "Asia/Kolkata",
    language: "English",
    dateFormat: "DD/MM/YYYY",
    autoSave: true,
    debugMode: false
  });

  // File Processing Settings
  const [fileSettings, setFileSettings] = useState({
    maxFileSize: [50], // MB
    supportedFormats: {
      pdf: true,
      docx: true,
      xlsx: true,
      pptx: true,
      txt: true,
      csv: true,
      jpg: false,
      png: false
    },
    ocrEnabled: true,
    autoClassification: true
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    documentProcessed: { email: true, sms: false, frequency: "immediate" },
    systemAlerts: { email: true, sms: true, frequency: "immediate" },
    weeklyReports: { email: true, sms: false, frequency: "weekly" },
    maintenanceAlerts: { email: true, sms: false, frequency: "immediate" }
  });

  // Security Settings
  const [securitySettings, setSecuritySettings] = useState({
    passwordMinLength: [8],
    requireTwoFactor: false,
    sessionTimeout: [60], // minutes
    maxLoginAttempts: [3],
    enableIPWhitelist: false,
    ipWhitelist: "",
    dataEncryption: true,
    auditLogging: true
  });

  // AI & ML Settings
  const [aiSettings, setAiSettings] = useState({
    aiProcessingEnabled: true,
    confidenceThreshold: [0.85],
    autoApprovalThreshold: [0.95],
    modelVersion: "v2.1.0",
    enablePreview: false
  });

  // System Performance Settings
  const [performanceSettings, setPerformanceSettings] = useState({
    maxConcurrentProcessing: [5],
    batchSize: [10],
    cacheEnabled: true,
    compressionEnabled: true,
    cdnEnabled: true
  });

  // Backup & Recovery Settings
  const [backupSettings, setBackupSettings] = useState({
    autoBackupEnabled: true,
    backupFrequency: "daily",
    retentionPeriod: [30], // days
    cloudBackupEnabled: false,
    encryptBackups: true
  });

  const handleSaveSettings = (settingType: string) => {
    toast({
      title: "Settings saved",
      description: `${settingType} settings have been successfully updated.`,
    });
  };

  const handleResetSettings = () => {
    toast({
      title: "Settings reset",
      description: "All settings have been reset to default values.",
    });
  };

  const handleExportConfig = () => {
    toast({
      title: "Configuration exported",
      description: "Settings have been exported to a configuration file.",
    });
  };

  const handleTestConnection = () => {
    toast({
      title: "Connection test",
      description: "Testing system connections...",
    });
  };

  // Active section state for sidebar navigation
  const [activeSection, setActiveSection] = useState("general");

  // Navigation items with enhanced metadata
  const navigationItems = [
    { id: "general", label: "General", icon: SettingsIcon, description: "Organization & preferences" },
    { id: "notifications", label: "Notifications", icon: Bell, description: "Alerts & communications" },
    { id: "security", label: "Security", icon: Shield, description: "Access & authentication" },
    { id: "processing", label: "Processing", icon: FileText, description: "File & document settings" },
    { id: "ai", label: "AI & ML", icon: Brain, description: "Machine learning config" },
    { id: "backup", label: "Backup", icon: HardDrive, description: "Data recovery settings" },
  ];

  return (
    <div className="min-h-screen pb-12">
      {/* Premium Header */}
      <div className="mb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground text-sm">
              Manage your system preferences, security, and operational parameters
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button 
              variant="outline" 
              onClick={handleExportConfig}
              className="h-11 px-6 rounded-xl border-2 hover:bg-muted/50 transition-all"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Config
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="outline"
                  className="h-11 px-6 rounded-xl border-2 hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reset All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-2xl font-bold">Reset All Settings</AlertDialogTitle>
                  <AlertDialogDescription className="text-base pt-2">
                    This will reset all settings to their default values. This action cannot be undone and may affect system behavior.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetSettings} className="rounded-xl bg-destructive hover:bg-destructive/90">
                    Reset Settings
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {/* Premium Layout with Sidebar Navigation */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <Card className="border-0 shadow-lg rounded-2xl overflow-hidden sticky top-6">
            <CardContent className="p-2">
              <nav className="space-y-1">
                {navigationItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200",
                        isActive 
                          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                          : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-5 w-5 shrink-0", isActive ? "text-primary-foreground" : "")} />
                      <div className="flex-1 min-w-0">
                        <div className={cn("font-semibold text-sm", isActive ? "text-primary-foreground" : "")}>
                          {item.label}
                        </div>
                        <div className={cn(
                          "text-xs truncate",
                          isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                        )}>
                          {item.description}
                        </div>
                      </div>
                      {isActive && <ChevronRight className="h-4 w-4 text-primary-foreground" />}
                    </button>
                  );
                })}
              </nav>
            </CardContent>
          </Card>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          <Tabs value={activeSection} onValueChange={setActiveSection} className="space-y-8">
            <TabsList className="hidden">
              {navigationItems.map(item => (
                <TabsTrigger key={item.id} value={item.id}>{item.label}</TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="general" className="space-y-6 mt-0">
              {/* Section Header */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">General Settings</h2>
                <p className="text-muted-foreground text-sm">Configure organization details and system preferences</p>
              </div>

              {/* Organization Settings */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-violet-500/5 via-violet-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                      <Globe className="h-6 w-6 text-violet-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Organization</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Basic organization information and localization</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="orgName" className="text-sm font-semibold flex items-center gap-2">
                        Organization Name
                        <Badge variant="secondary" className="text-xs border-0 rounded-md">Required</Badge>
                      </Label>
                      <Input
                        id="orgName"
                        value={generalSettings.organizationName}
                        onChange={(e) => setGeneralSettings({
                          ...generalSettings,
                          organizationName: e.target.value
                        })}
                        className="h-11 rounded-xl border-border/50 focus:border-primary/50 transition-colors"
                        placeholder="Enter organization name"
                      />
                      <p className="text-xs text-muted-foreground">This name appears across the system</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone" className="text-sm font-semibold">Timezone</Label>
                      <Select 
                        value={generalSettings.timezone}
                        onValueChange={(value) => setGeneralSettings({
                          ...generalSettings,
                          timezone: value
                        })}
                      >
                        <SelectTrigger className="h-11 rounded-xl border-border/50 hover:border-primary/50 transition-colors">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="Asia/Kolkata">🇮🇳 Asia/Kolkata (IST)</SelectItem>
                          <SelectItem value="UTC">🌍 UTC</SelectItem>
                          <SelectItem value="US/Eastern">🇺🇸 US/Eastern (EST)</SelectItem>
                          <SelectItem value="Europe/London">🇬🇧 Europe/London (GMT)</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">Used for timestamps and scheduling</p>
                    </div>
                  </div>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="language" className="text-sm font-semibold">Language</Label>
                      <Select 
                        value={generalSettings.language}
                        onValueChange={(value) => setGeneralSettings({
                          ...generalSettings,
                          language: value
                        })}
                      >
                        <SelectTrigger className="h-11 rounded-xl border-border/50 hover:border-primary/50 transition-colors">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="English">English</SelectItem>
                          <SelectItem value="Hindi">हिन्दी (Hindi)</SelectItem>
                          <SelectItem value="Malayalam">മലയാളം (Malayalam)</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">Interface display language</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dateFormat" className="text-sm font-semibold">Date Format</Label>
                      <Select 
                        value={generalSettings.dateFormat}
                        onValueChange={(value) => setGeneralSettings({
                          ...generalSettings,
                          dateFormat: value
                        })}
                      >
                        <SelectTrigger className="h-11 rounded-xl border-border/50 hover:border-primary/50 transition-colors">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (19/11/2025)</SelectItem>
                          <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (11/19/2025)</SelectItem>
                          <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2025-11-19)</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">How dates are displayed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* System Preferences */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-purple-500/5 via-purple-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                      <Zap className="h-6 w-6 text-purple-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">System Behavior</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Control how the system operates and responds</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5 pt-6">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center">
                        <Save className="h-5 w-5 text-purple-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">Auto Save</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Automatically save changes without manual confirmation
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={generalSettings.autoSave}
                      onCheckedChange={(checked) => setGeneralSettings({
                        ...generalSettings,
                        autoSave: checked
                      })}
                      className="data-[state=checked]:bg-purple-500"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">Debug Mode</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Enable detailed system logging for troubleshooting
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={generalSettings.debugMode}
                      onCheckedChange={(checked) => setGeneralSettings({
                        ...generalSettings,
                        debugMode: checked
                      })}
                      className="data-[state=checked]:bg-amber-500"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Save Button */}
              <div className="flex items-center justify-between p-6 rounded-2xl bg-gradient-to-r from-primary/5 to-transparent border border-primary/10">
                <div className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-semibold text-sm">Save your changes</p>
                    <p className="text-xs text-muted-foreground">Changes will take effect immediately</p>
                  </div>
                </div>
                <Button 
                  onClick={() => handleSaveSettings("General")}
                  className="h-11 px-8 rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 font-semibold"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6 mt-0">
              {/* Section Header */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">Notifications</h2>
                <p className="text-muted-foreground text-sm">Manage how you receive alerts and updates</p>
              </div>

              {/* Global Notification Controls */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-amber-500/5 via-amber-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                      <Bell className="h-6 w-6 text-amber-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Notification Channels</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Choose how you want to receive notifications</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5 pt-6">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center">
                        <Mail className="h-5 w-5 text-amber-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">Email Notifications</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Receive notifications via email
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationSettings.emailNotifications}
                      onCheckedChange={(checked) => setNotificationSettings({
                        ...notificationSettings,
                        emailNotifications: checked
                      })}
                      className="data-[state=checked]:bg-amber-500"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center">
                        <Smartphone className="h-5 w-5 text-green-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">SMS Notifications</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Receive notifications via text message
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationSettings.smsNotifications}
                      onCheckedChange={(checked) => setNotificationSettings({
                        ...notificationSettings,
                        smsNotifications: checked
                      })}
                      className="data-[state=checked]:bg-green-500"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Notification Types */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-violet-500/5 via-violet-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                      <MessageSquare className="h-6 w-6 text-violet-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Notification Preferences</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Configure alerts for specific events</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  {Object.entries(notificationSettings).filter(([key]) => 
                    typeof notificationSettings[key as keyof typeof notificationSettings] === 'object' &&
                    notificationSettings[key as keyof typeof notificationSettings] !== null
                  ).map(([key, setting]) => (
                    <div key={key} className="p-5 rounded-xl bg-muted/30 hover:bg-muted/40 transition-colors border border-border/50">
                      <h5 className="font-semibold mb-4 capitalize text-sm">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </h5>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            id={`${key}-email`}
                            checked={(setting as any).email}
                            onCheckedChange={(checked) => {
                              setNotificationSettings({
                                ...notificationSettings,
                                [key]: { ...(setting as any), email: checked }
                              });
                            }}
                            className="rounded-md data-[state=checked]:bg-violet-500 data-[state=checked]:border-violet-500"
                          />
                          <Label htmlFor={`${key}-email`} className="text-sm font-medium cursor-pointer">
                            <Mail className="h-3.5 w-3.5 inline mr-1.5" />
                            Email
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            id={`${key}-sms`}
                            checked={(setting as any).sms}
                            onCheckedChange={(checked) => {
                              setNotificationSettings({
                                ...notificationSettings,
                                [key]: { ...(setting as any), sms: checked }
                              });
                            }}
                            className="rounded-md data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                          />
                          <Label htmlFor={`${key}-sms`} className="text-sm font-medium cursor-pointer">
                            <Smartphone className="h-3.5 w-3.5 inline mr-1.5" />
                            SMS
                          </Label>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Frequency</Label>
                          <Select 
                            value={(setting as any).frequency}
                            onValueChange={(value) => {
                              setNotificationSettings({
                                ...notificationSettings,
                                [key]: { ...(setting as any), frequency: value }
                              });
                            }}
                          >
                            <SelectTrigger className="h-9 rounded-lg border-border/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="immediate">⚡ Immediate</SelectItem>
                              <SelectItem value="hourly">🕐 Hourly</SelectItem>
                              <SelectItem value="daily">📅 Daily</SelectItem>
                              <SelectItem value="weekly">📊 Weekly</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Save Button */}
              <div className="flex items-center justify-between p-6 rounded-2xl bg-gradient-to-r from-amber-500/5 to-transparent border border-amber-500/10">
                <div className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-amber-500" />
                  <div>
                    <p className="font-semibold text-sm">Update notification preferences</p>
                    <p className="text-xs text-muted-foreground">Changes apply to all future notifications</p>
                  </div>
                </div>
                <Button 
                  onClick={() => handleSaveSettings("Notification")}
                  className="h-11 px-8 rounded-xl bg-amber-500 hover:bg-amber-600 shadow-lg shadow-amber-500/25 font-semibold"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="security" className="space-y-6 mt-0">
              {/* Section Header */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">Security</h2>
                <p className="text-muted-foreground text-sm">Manage authentication, access control, and data protection</p>
              </div>

              {/* Authentication Settings */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-red-500/5 via-red-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center">
                      <Shield className="h-6 w-6 text-red-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Authentication & Access</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Configure password and login security policies</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold">Minimum Password Length</Label>
                      <Badge variant="secondary" className="border-0 rounded-lg font-semibold">
                        {securitySettings.passwordMinLength[0]} characters
                      </Badge>
                    </div>
                    <Slider
                      value={securitySettings.passwordMinLength}
                      onValueChange={(value) => setSecuritySettings({
                        ...securitySettings,
                        passwordMinLength: value
                      })}
                      max={20}
                      min={6}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Minimum (6 chars)</span>
                      <span>Maximum (20 chars)</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center">
                        <Key className="h-5 w-5 text-red-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">Two-Factor Authentication</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Require 2FA for all user accounts
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={securitySettings.requireTwoFactor}
                      onCheckedChange={(checked) => setSecuritySettings({
                        ...securitySettings,
                        requireTwoFactor: checked
                      })}
                      className="data-[state=checked]:bg-red-500"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold">Session Timeout</Label>
                      <Badge variant="secondary" className="border-0 rounded-lg font-semibold">
                        {securitySettings.sessionTimeout[0]} minutes
                      </Badge>
                    </div>
                    <Slider
                      value={securitySettings.sessionTimeout}
                      onValueChange={(value) => setSecuritySettings({
                        ...securitySettings,
                        sessionTimeout: value
                      })}
                      max={480}
                      min={15}
                      step={15}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>15 min</span>
                      <span>8 hours</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold">Max Login Attempts</Label>
                      <Badge variant="secondary" className="border-0 rounded-lg font-semibold">
                        {securitySettings.maxLoginAttempts[0]} attempts
                      </Badge>
                    </div>
                    <Slider
                      value={securitySettings.maxLoginAttempts}
                      onValueChange={(value) => setSecuritySettings({
                        ...securitySettings,
                        maxLoginAttempts: value
                      })}
                      max={10}
                      min={2}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>2 attempts</span>
                      <span>10 attempts</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Data Security & Encryption */}
              <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-green-500/5 via-green-500/3 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                      <Database className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Data Protection</CardTitle>
                      <CardDescription className="text-sm mt-0.5">Configure encryption and audit logging</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">IP Whitelist</p>
                    <p className="text-sm text-muted-foreground">Restrict access by IP address</p>
                  </div>
                  <Switch
                    checked={securitySettings.enableIPWhitelist}
                    onCheckedChange={(checked) => setSecuritySettings({
                      ...securitySettings,
                      enableIPWhitelist: checked
                    })}
                  />
                </div>
                {securitySettings.enableIPWhitelist && (
                  <div>
                    <Label htmlFor="ipWhitelist">Allowed IP Addresses</Label>
                    <Textarea
                      id="ipWhitelist"
                      placeholder="Enter IP addresses, one per line"
                      value={securitySettings.ipWhitelist}
                      onChange={(e) => setSecuritySettings({
                        ...securitySettings,
                        ipWhitelist: e.target.value
                      })}
                    />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Data Encryption</p>
                    <p className="text-sm text-muted-foreground">Encrypt data at rest</p>
                  </div>
                  <Switch
                    checked={securitySettings.dataEncryption}
                    onCheckedChange={(checked) => setSecuritySettings({
                      ...securitySettings,
                      dataEncryption: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Audit Logging</p>
                    <p className="text-sm text-muted-foreground">Log all user actions</p>
                  </div>
                  <Switch
                    checked={securitySettings.auditLogging}
                    onCheckedChange={(checked) => setSecuritySettings({
                      ...securitySettings,
                      auditLogging: checked
                    })}
                  />
                </div>
              </CardContent>
            </Card>

              {/* Save Button */}
              <div className="flex items-center justify-between p-6 rounded-2xl bg-gradient-to-r from-red-500/5 to-transparent border border-red-500/10">
                <div className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-red-500" />
                  <div>
                    <p className="font-semibold text-sm">Save security changes</p>
                    <p className="text-xs text-muted-foreground">Changes will take effect after save</p>
                  </div>
                </div>
                <Button 
                  onClick={() => handleSaveSettings("Security")}
                  className="h-11 px-8 rounded-xl bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/25 font-semibold"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </TabsContent>

        <TabsContent value="processing" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* File Processing */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5" />
                  File Processing
                </CardTitle>
                <CardDescription>
                  Configure file upload and processing settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Maximum File Size (MB)</Label>
                  <div className="mt-2">
                    <Slider
                      value={fileSettings.maxFileSize}
                      onValueChange={(value) => setFileSettings({
                        ...fileSettings,
                        maxFileSize: value
                      })}
                      max={500}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-1">
                      <span>1 MB</span>
                      <span>{fileSettings.maxFileSize[0]} MB</span>
                      <span>500 MB</span>
                    </div>
                  </div>
                </div>
                <div>
                  <Label>Supported File Formats</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {Object.entries(fileSettings.supportedFormats).map(([format, enabled]) => (
                      <div key={format} className="flex items-center space-x-2">
                        <Checkbox
                          id={format}
                          checked={enabled}
                          onCheckedChange={(checked) => setFileSettings({
                            ...fileSettings,
                            supportedFormats: {
                              ...fileSettings.supportedFormats,
                              [format]: checked
                            }
                          })}
                        />
                        <Label htmlFor={format} className="uppercase">{format}</Label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">OCR Processing</p>
                    <p className="text-sm text-muted-foreground">Extract text from images</p>
                  </div>
                  <Switch
                    checked={fileSettings.ocrEnabled}
                    onCheckedChange={(checked) => setFileSettings({
                      ...fileSettings,
                      ocrEnabled: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Auto Classification</p>
                    <p className="text-sm text-muted-foreground">Automatically classify documents</p>
                  </div>
                  <Switch
                    checked={fileSettings.autoClassification}
                    onCheckedChange={(checked) => setFileSettings({
                      ...fileSettings,
                      autoClassification: checked
                    })}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Performance Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Performance Settings
                </CardTitle>
                <CardDescription>
                  Configure system performance parameters
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Concurrent Processing Limit</Label>
                  <div className="mt-2">
                    <Slider
                      value={performanceSettings.maxConcurrentProcessing}
                      onValueChange={(value) => setPerformanceSettings({
                        ...performanceSettings,
                        maxConcurrentProcessing: value
                      })}
                      max={20}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-1">
                      <span>1 file</span>
                      <span>{performanceSettings.maxConcurrentProcessing[0]} files</span>
                      <span>20 files</span>
                    </div>
                  </div>
                </div>
                <div>
                  <Label>Batch Processing Size</Label>
                  <div className="mt-2">
                    <Slider
                      value={performanceSettings.batchSize}
                      onValueChange={(value) => setPerformanceSettings({
                        ...performanceSettings,
                        batchSize: value
                      })}
                      max={50}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-1">
                      <span>1 file</span>
                      <span>{performanceSettings.batchSize[0]} files</span>
                      <span>50 files</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Enable Caching</p>
                    <p className="text-sm text-muted-foreground">Cache processed results</p>
                  </div>
                  <Switch
                    checked={performanceSettings.cacheEnabled}
                    onCheckedChange={(checked) => setPerformanceSettings({
                      ...performanceSettings,
                      cacheEnabled: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Data Compression</p>
                    <p className="text-sm text-muted-foreground">Compress stored data</p>
                  </div>
                  <Switch
                    checked={performanceSettings.compressionEnabled}
                    onCheckedChange={(checked) => setPerformanceSettings({
                      ...performanceSettings,
                      compressionEnabled: checked
                    })}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
          <Button onClick={() => handleSaveSettings("Processing")} className="w-full">
            <Save className="h-4 w-4 mr-2" />
            Save Processing Settings
          </Button>
        </TabsContent>

        <TabsContent value="ai" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                AI & Machine Learning
              </CardTitle>
              <CardDescription>
                Configure AI processing and model settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">AI Processing</p>
                  <p className="text-sm text-muted-foreground">Enable AI-powered document analysis</p>
                </div>
                <Switch
                  checked={aiSettings.aiProcessingEnabled}
                  onCheckedChange={(checked) => setAiSettings({
                    ...aiSettings,
                    aiProcessingEnabled: checked
                  })}
                />
              </div>

              {aiSettings.aiProcessingEnabled && (
                <div className="space-y-4">
                  <div>
                    <Label>Confidence Threshold</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      Minimum confidence level for AI predictions
                    </p>
                    <Slider
                      value={aiSettings.confidenceThreshold}
                      onValueChange={(value) => setAiSettings({
                        ...aiSettings,
                        confidenceThreshold: value
                      })}
                      max={1}
                      min={0.5}
                      step={0.05}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-1">
                      <span>50%</span>
                      <span>{Math.round(aiSettings.confidenceThreshold[0] * 100)}%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  <div>
                    <Label>Auto-Approval Threshold</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      Confidence level for automatic approval
                    </p>
                    <Slider
                      value={aiSettings.autoApprovalThreshold}
                      onValueChange={(value) => setAiSettings({
                        ...aiSettings,
                        autoApprovalThreshold: value
                      })}
                      max={1}
                      min={0.8}
                      step={0.05}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground mt-1">
                      <span>80%</span>
                      <span>{Math.round(aiSettings.autoApprovalThreshold[0] * 100)}%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="modelVersion">Model Version</Label>
                    <Select 
                      value={aiSettings.modelVersion}
                      onValueChange={(value) => setAiSettings({
                        ...aiSettings,
                        modelVersion: value
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="v2.1.0">v2.1.0 (Current)</SelectItem>
                        <SelectItem value="v2.0.5">v2.0.5 (Stable)</SelectItem>
                        <SelectItem value="v2.2.0-beta">v2.2.0-beta (Preview)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enable Preview Features</p>
                      <p className="text-sm text-muted-foreground">Test experimental AI features</p>
                    </div>
                    <Switch
                      checked={aiSettings.enablePreview}
                      onCheckedChange={(checked) => setAiSettings({
                        ...aiSettings,
                        enablePreview: checked
                      })}
                    />
                  </div>
                </div>
              )}
              <Button onClick={() => handleSaveSettings("AI")} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                Save AI Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backup" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Backup & Recovery
              </CardTitle>
              <CardDescription>
                Configure backup schedules and data retention policies
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto Backup</p>
                  <p className="text-sm text-muted-foreground">Automatically backup system data</p>
                </div>
                <Switch
                  checked={backupSettings.autoBackupEnabled}
                  onCheckedChange={(checked) => setBackupSettings({
                    ...backupSettings,
                    autoBackupEnabled: checked
                  })}
                />
              </div>

              {backupSettings.autoBackupEnabled && (
                <>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="backupFreq">Backup Frequency</Label>
                    <Select 
                      value={backupSettings.backupFrequency}
                      onValueChange={(value) => setBackupSettings({
                        ...backupSettings,
                        backupFrequency: value
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Retention Period (days)</Label>
                    <div className="mt-2">
                      <Slider
                        value={backupSettings.retentionPeriod}
                        onValueChange={(value) => setBackupSettings({
                          ...backupSettings,
                          retentionPeriod: value
                        })}
                        max={365}
                        min={7}
                        step={1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-sm text-muted-foreground mt-1">
                        <span>7 days</span>
                        <span>{backupSettings.retentionPeriod[0]} days</span>
                        <span>365 days</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Cloud Backup</p>
                      <p className="text-sm text-muted-foreground">Store backups in cloud storage</p>
                    </div>
                    <Switch
                      checked={backupSettings.cloudBackupEnabled}
                      onCheckedChange={(checked) => setBackupSettings({
                        ...backupSettings,
                        cloudBackupEnabled: checked
                      })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Encrypt Backups</p>
                      <p className="text-sm text-muted-foreground">Encrypt backup files</p>
                    </div>
                    <Switch
                      checked={backupSettings.encryptBackups}
                      onCheckedChange={(checked) => setBackupSettings({
                        ...backupSettings,
                        encryptBackups: checked
                      })}
                    />
                  </div>
                </div>
                </>
              )}

              <div className="flex gap-2 pt-4">
                <Button variant="outline" className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Manual Backup
                </Button>
                <Button variant="outline" className="flex-1">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Test Restore
                </Button>
              </div>

              <Button onClick={() => handleSaveSettings("Backup")} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                Save Backup Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
