/**
 * Role-Based Access Control Configuration
 * Simple role -> allowed pages mapping
 */

export type UserRole = 'admin' | 'manager' | 'executive' | 'staff' | 'viewer';

export interface RoutePermission {
  path: string;
  roles: UserRole[];
  icon?: any;
  title?: string;
}

// ✅ FIX: Use actual route paths from your app
export const ROUTE_PERMISSIONS: RoutePermission[] = [
  // Everyone can access (use /dashboard prefix)
  { path: '/dashboard', roles: ['admin', 'manager', 'executive', 'staff', 'viewer'], title: 'Dashboard' },
  { path: '/profile', roles: ['admin', 'manager', 'executive', 'staff', 'viewer'], title: 'Profile' },

  // Upload & Search (staff and above)
  { path: '/upload', roles: ['admin', 'manager', 'executive', 'staff'], title: 'Upload Documents' },
  { path: '/search', roles: ['admin', 'manager', 'executive', 'staff', 'viewer'], title: 'Search & Browse' },
  { path: '/document', roles: ['admin', 'manager', 'executive', 'staff', 'viewer'], title: 'Documents' },

  // AI Assistant (all authenticated users)
  { path: '/rag', roles: ['admin', 'manager', 'executive', 'staff', 'viewer'], title: 'AI Assistant' },

  // Management Pages (higher roles)
  { path: '/compliance', roles: ['admin', 'manager', 'executive'], title: 'Compliance' },
  { path: '/analytics', roles: ['admin', 'manager'], title: 'Analytics' },
  { path: '/users', roles: ['admin'], title: 'User Management' },
  { path: '/settings', roles: ['admin', 'manager'], title: 'Settings' },
];

/**
 * Check if user role can access a route
 */
export function canAccessRoute(userRole: UserRole | undefined, path: string): boolean {
  if (!userRole) return false;

  // ✅ FIX: Find exact or prefix match
  const permission = ROUTE_PERMISSIONS.find(p =>
    path === p.path || path.startsWith(p.path + '/')
  );

  // If no permission defined, deny by default
  if (!permission) {
    console.warn(`⚠️ No RBAC rule for path: ${path}`);
    return false;
  }

  const allowed = permission.roles.includes(userRole);

  return allowed;
}

/**
 * Get allowed routes for a user role
 */
export function getAllowedRoutes(userRole: UserRole | undefined): RoutePermission[] {
  if (!userRole) return [];

  const allowed = ROUTE_PERMISSIONS.filter(p => p.roles.includes(userRole));

  return allowed;
}

/**
 * Get user role display name
 */
export function getRoleDisplayName(role: UserRole): string {
  const roleNames: Record<UserRole, string> = {
    admin: 'Administrator',
    manager: 'Manager',
    executive: 'Executive',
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
    executive: 'secondary',
    staff: 'outline',
    viewer: 'outline'
  };
  return colors[role] || 'outline';
}
