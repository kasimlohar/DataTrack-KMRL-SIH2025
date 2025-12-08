/**
 * Role-Based Access Control Configuration
 * Simple role -> allowed pages mapping
 */

export type UserRole = 'admin' | 'manager' | 'officer' | 'staff' | 'viewer';

export interface RoutePermission {
  path: string;
  roles: UserRole[];
  icon?: any;
  title?: string;
}

// Define which roles can access which routes
export const ROUTE_PERMISSIONS: RoutePermission[] = [
  // Everyone can access
  { path: '/dashboard', roles: ['admin', 'manager', 'officer', 'staff', 'viewer'], title: 'Dashboard' },
  { path: '/profile', roles: ['admin', 'manager', 'officer', 'staff', 'viewer'], title: 'Profile' },

  // Upload & Search
  { path: '/upload', roles: ['admin', 'manager', 'officer', 'staff'], title: 'Upload Documents' },
  { path: '/search', roles: ['admin', 'manager', 'officer', 'staff', 'viewer'], title: 'Search & Browse' },
  { path: '/document', roles: ['admin', 'manager', 'officer', 'staff', 'viewer'], title: 'Documents' },

  // Management Pages
  { path: '/compliance', roles: ['admin', 'manager', 'officer'], title: 'Compliance' },
  { path: '/analytics', roles: ['admin', 'manager'], title: 'Analytics' },
  { path: '/users', roles: ['admin'], title: 'User Management' },
  { path: '/settings', roles: ['admin', 'manager'], title: 'Settings' },
];

/**
 * Check if user role can access a route
 */
export function canAccessRoute(userRole: UserRole | undefined, path: string): boolean {
  if (!userRole) return false;

  // Find matching route (check if path starts with route path)
  const permission = ROUTE_PERMISSIONS.find(p => path.startsWith(p.path));

  // If no permission defined, deny by default
  if (!permission) return false;

  // Check if user role is in allowed roles
  return permission.roles.includes(userRole);
}

/**
 * Get allowed routes for a user role
 */
export function getAllowedRoutes(userRole: UserRole | undefined): RoutePermission[] {
  if (!userRole) return [];

  return ROUTE_PERMISSIONS.filter(p => p.roles.includes(userRole));
}

/**
 * Get user role display name
 */
export function getRoleDisplayName(role: UserRole): string {
  const roleNames: Record<UserRole, string> = {
    admin: 'Administrator',
    manager: 'Manager',
    officer: 'Officer',
    staff: 'Staff',
    viewer: 'Viewer'
  };
  return roleNames[role] || role;
}

/**
 * Get role badge color
 */
export function getRoleBadgeColor(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    admin: 'destructive',
    manager: 'default',
    officer: 'secondary',
    staff: 'outline',
    viewer: 'outline'
  };
  return colors[role] || 'outline';
}