/**
 * Role-based panel menu (CLAUDE.md §2, §8; K-071). Each entry lists exactly the roles its API endpoints accept
 * (`@StaffAuth` in apps/api), so nobody sees a menu item that would only answer 403. The server still checks
 * every request; hiding is for clarity, not security.
 */
import type { IconName } from '../../components/ui/Icon.tsx';

export const ROLES = ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;
export type Role = (typeof ROLES)[number];

const ALL: readonly Role[] = ROLES;
const ADMINS: readonly Role[] = ['ADMIN', 'SUPER_ADMIN'];
const UNIT_DESK: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
const LIBRARY: readonly Role[] = ['LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];
const CONTENT: readonly Role[] = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];
/** Notification centre (API CAMPAIGN_ROLES, K-036). */
const CAMPAIGN: readonly Role[] = ['UNIT_MANAGER', 'CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];
/** Appointment & library usage reports (API REPORT_ROLES, K-038). */
const REPORTS: readonly Role[] = ['UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];

export type MenuKey = 'home' | 'appContent' | 'appointments' | 'complaints' | 'library' | 'notifications' | 'reports' | 'pharmacies' | 'markets' | 'announcements' | 'contacts' | 'neighborhoods' | 'gallery' | 'events' | 'poi' | 'waste' | 'outages' | 'surveys' | 'lostFound' | 'staff' | 'audit' | 'account';

export type MenuItem = {
  key: MenuKey;
  href: string;
  icon: IconName;
  roles: readonly Role[];
  group: 'main' | 'content' | 'system';
  /** Screens arrive slice by slice; an entry is shown only once its page exists. */
  ready: boolean;
};

export const MENU: readonly MenuItem[] = [
  { key: 'home', href: '/', icon: 'home', roles: ALL, group: 'main', ready: true },
  { key: 'appointments', href: '/appointments', icon: 'calendar', roles: UNIT_DESK, group: 'main', ready: true },
  { key: 'complaints', href: '/complaints', icon: 'message', roles: UNIT_DESK, group: 'main', ready: true },
  { key: 'library', href: '/library', icon: 'book', roles: LIBRARY, group: 'main', ready: true },
  { key: 'notifications', href: '/notifications', icon: 'bell', roles: CAMPAIGN, group: 'main', ready: true },
  { key: 'reports', href: '/reports', icon: 'chart', roles: REPORTS, group: 'main', ready: true },
  { key: 'appContent', href: '/content/app', icon: 'phoneApp', roles: CONTENT, group: 'content', ready: true },
  { key: 'pharmacies', href: '/content/pharmacies', icon: 'pharmacy', roles: CONTENT, group: 'content', ready: true },
  { key: 'markets', href: '/content/markets', icon: 'basket', roles: CONTENT, group: 'content', ready: true },
  { key: 'announcements', href: '/content/announcements', icon: 'megaphone', roles: CONTENT, group: 'content', ready: true },
  { key: 'contacts', href: '/content/contacts', icon: 'phone', roles: CONTENT, group: 'content', ready: true },
  { key: 'neighborhoods', href: '/content/neighborhoods', icon: 'users', roles: CONTENT, group: 'content', ready: true },
  { key: 'gallery', href: '/content/gallery', icon: 'image', roles: CONTENT, group: 'content', ready: true },
  { key: 'events', href: '/content/events', icon: 'calendar', roles: CONTENT, group: 'content', ready: true },
  { key: 'poi', href: '/content/poi', icon: 'pin', roles: CONTENT, group: 'content', ready: true },
  { key: 'waste', href: '/content/waste', icon: 'trash', roles: CONTENT, group: 'content', ready: true },
  { key: 'outages', href: '/content/outages', icon: 'bolt', roles: CONTENT, group: 'content', ready: true },
  { key: 'surveys', href: '/content/surveys', icon: 'poll', roles: CONTENT, group: 'content', ready: true },
  { key: 'lostFound', href: '/content/lost-found', icon: 'shield', roles: CONTENT, group: 'content', ready: true },
  { key: 'staff', href: '/staff', icon: 'users', roles: ADMINS, group: 'system', ready: true },
  { key: 'audit', href: '/audit', icon: 'list', roles: ADMINS, group: 'system', ready: true },
  { key: 'account', href: '/account', icon: 'user', roles: ALL, group: 'system', ready: true },
];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function canAccess(role: string, key: MenuKey): boolean {
  const item = MENU.find((m) => m.key === key);
  return !!item && isRole(role) && item.roles.includes(role);
}

/** Menu for a role; an unknown role (e.g. a citizen token) gets nothing. */
export function menuFor(role: string, { includePlanned = false } = {}): MenuItem[] {
  if (!isRole(role)) return [];
  return MENU.filter((m) => m.roles.includes(role) && (m.ready || includePlanned));
}

/** Which entry is active for a path: the longest matching prefix (so `/` only matches the home page). */
export function activeKey(pathname: string, items: readonly Pick<MenuItem, 'key' | 'href'>[]): MenuKey | null {
  let best: Pick<MenuItem, 'key' | 'href'> | null = null;
  for (const m of items) {
    const hit = m.href === '/' ? pathname === '/' : pathname === m.href || pathname.startsWith(`${m.href}/`);
    if (hit && (!best || m.href.length > best.href.length)) best = m;
  }
  return best?.key ?? null;
}

/**
 * Appointment set-up (services, weekly templates, slot generation, closures; K-075): the API's MANAGERS list.
 * Desk STAFF only see the daily list.
 */
export function canManageAppointments(role: string): boolean {
  return role === 'UNIT_MANAGER' || role === 'ADMIN' || role === 'SUPER_ADMIN';
}

/** Moderation queue, priority, moving to another unit, merging (API COMPLAINT_MANAGER_ROLES). */
export const canManageComplaints = canManageAppointments;

/** Creating or editing a unit itself is for administrators only (`POST/PATCH /admin/units`). */
export function canEditUnits(role: string): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

/** Roles whose work is limited to their own units (K-026); the rest see every unit. */
export function isUnitScoped(role: string): boolean {
  return role !== 'ADMIN' && role !== 'SUPER_ADMIN';
}
