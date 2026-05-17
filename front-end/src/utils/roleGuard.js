// Defined roles in the system
export const ROLES = {
  ADMIN: 'admin',
  POLICE: 'police',
  JUDGE: 'judge',
  VICTIM: 'victim',
};

// Role → default redirect path after login
export const ROLE_HOME = {
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.POLICE]: '/police/dashboard',
  [ROLES.JUDGE]: '/court/dashboard',
  [ROLES.VICTIM]: '/victim/dashboard',
};

// Role → sidebar label
export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.POLICE]: 'Police Officer',
  [ROLES.JUDGE]: 'Judge / Court',
  [ROLES.VICTIM]: 'Victim / Citizen',
};

// Role → accent color class
export const ROLE_COLORS = {
  [ROLES.ADMIN]: 'role-admin',
  [ROLES.POLICE]: 'role-police',
  [ROLES.JUDGE]: 'role-judge',
  [ROLES.VICTIM]: 'role-victim',
};

/**
 * Check if a given role is allowed based on an allowed list.
 * @param {string} userRole - The role from the auth store.
 * @param {string[]} allowedRoles - Roles permitted for this route.
 * @returns {boolean}
 */
export const isAllowed = (userRole, allowedRoles = []) => {
  return allowedRoles.includes(userRole);
};

/**
 * Get navigation items visible to a given role.
 */
export const getNavItems = (role) => {
  const all = [
    // Police routes
    {
      label: 'Dashboard',
      path: '/police/dashboard',
      roles: [ROLES.POLICE, ROLES.ADMIN],
      section: 'police',
      icon: 'LayoutDashboard',
    },
    {
      label: 'FIR List',
      path: '/police/firs',
      roles: [ROLES.POLICE, ROLES.ADMIN],
      section: 'police',
      icon: 'FileText',
    },
    {
      label: 'Register FIR',
      path: '/police/firs/new',
      roles: [ROLES.POLICE],
      section: 'police',
      icon: 'FilePlus',
    },
    // Court routes
    {
      label: 'Dashboard',
      path: '/court/dashboard',
      roles: [ROLES.JUDGE, ROLES.ADMIN],
      section: 'court',
      icon: 'LayoutDashboard',
    },
    {
      label: 'Cases',
      path: '/court/cases',
      roles: [ROLES.JUDGE, ROLES.ADMIN],
      section: 'court',
      icon: 'Briefcase',
    },
    {
      label: 'Hearings',
      path: '/court/hearings',
      roles: [ROLES.JUDGE, ROLES.ADMIN],
      section: 'court',
      icon: 'Calendar',
    },
    // Victim routes
    {
      label: 'My Cases',
      path: '/victim/dashboard',
      roles: [ROLES.VICTIM],
      section: 'victim',
      icon: 'LayoutDashboard',
    },
    {
      label: 'Track Case',
      path: '/victim/tracker',
      roles: [ROLES.VICTIM],
      section: 'victim',
      icon: 'Search',
    },
    // Admin routes
    {
      label: 'Dashboard',
      path: '/admin/dashboard',
      roles: [ROLES.ADMIN],
      section: 'admin',
      icon: 'LayoutDashboard',
    },
    {
      label: 'Analytics',
      path: '/admin/analytics',
      roles: [ROLES.ADMIN],
      section: 'admin',
      icon: 'BarChart2',
    },
    {
      label: 'Crime Heatmap',
      path: '/admin/heatmap',
      roles: [ROLES.ADMIN],
      section: 'admin',
      icon: 'Map',
    },
  ];

  return all.filter((item) => item.roles.includes(role));
};
