import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Building2,
  Landmark,
  DoorOpen,
  Users,
  Wrench,
  CreditCard,
  MessageSquareWarning,
  BarChart3,
  ShieldAlert,
  UserCheck,
  QrCode,
  ClipboardList,
  CalendarClock,
  ShoppingBag,
  KeyRound,
  Sparkles,
  Package,
  Car,
} from 'lucide-react';
import type { UserRole } from '@/context/RoleContext';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: '/dashboard/admin', icon: LayoutDashboard },
  { label: 'Society', to: '/society', icon: Landmark },
  { label: 'Buildings', to: '/buildings', icon: Building2 },
  { label: 'Flats', to: '/flats', icon: DoorOpen },
  { label: 'Residents', to: '/residents', icon: Users },
  { label: 'Staff', to: '/staff', icon: Wrench },
  { label: 'Billing & Dues', to: '/billing', icon: CreditCard },
  { label: 'Complaints', to: '/complaints', icon: MessageSquareWarning },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Audit Logs', to: '/audit', icon: ShieldAlert },
];

const RESIDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard/resident', icon: LayoutDashboard },
  { label: 'Profile', to: '/resident-profile', icon: UserCheck },
  { label: 'Pay Dues', to: '/billing', icon: CreditCard },
  { label: 'Visitor Pass', to: '/visitors/entry', icon: QrCode },
  { label: 'Complaints', to: '/complaints', icon: MessageSquareWarning },
  { label: 'Facilities', to: '/facilities', icon: CalendarClock },
  { label: 'Marketplace', to: '/marketplace', icon: ShoppingBag },
  { label: 'To-Let', to: '/to-let', icon: KeyRound },
  { label: 'Services', to: '/services', icon: Sparkles },
  { label: 'Parcels', to: '/parcels', icon: Package },
];

const GUARD_NAV: NavItem[] = [
  { label: 'Gate Console', to: '/dashboard/guard', icon: LayoutDashboard },
  { label: 'Gate Check-In', to: '/visitors/entry', icon: QrCode },
  { label: 'Visitor Logs', to: '/visitors/logs', icon: ClipboardList },
  { label: 'Parcels', to: '/parcels', icon: Package },
  { label: 'Parking', to: '/parking', icon: Car },
  { label: 'Visitors', to: '/visitors', icon: Users },
];

const STAFF_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard/staff', icon: LayoutDashboard },
  { label: 'Work Orders', to: '/complaints', icon: MessageSquareWarning },
  { label: 'Staff Directory', to: '/staff', icon: Wrench },
];

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  ADMIN: ADMIN_NAV,
  RESIDENT: RESIDENT_NAV,
  GUARD: GUARD_NAV,
  STAFF: STAFF_NAV,
};

export const ROLE_DRAWER_EXTRA: Partial<Record<UserRole, NavItem[]>> = {
  RESIDENT: [{ label: 'Visitor Logs', to: '/visitors/logs', icon: ClipboardList }],
  GUARD: [{ label: 'Staff Directory', to: '/staff', icon: Wrench }],
  STAFF: [{ label: 'Parcels', to: '/parcels', icon: Package }],
};

export interface BottomNavEntry {
  label: string;
  to?: string;
  icon: LucideIcon;
  isAction?: boolean;
}

export const ROLE_BOTTOM_NAV: Record<UserRole, Omit<BottomNavEntry, 'isAction'>[]> = {
  RESIDENT: [
    { label: 'Home', to: '/dashboard/resident', icon: LayoutDashboard },
    { label: 'Pass', to: '/visitors/entry', icon: QrCode },
    { label: 'Dues', to: '/billing', icon: CreditCard },
    { label: 'Issues', to: '/complaints', icon: MessageSquareWarning },
  ],
  ADMIN: [
    { label: 'Overview', to: '/dashboard/admin', icon: LayoutDashboard },
    { label: 'Residents', to: '/residents', icon: Users },
    { label: 'Flats', to: '/flats', icon: DoorOpen },
    { label: 'Billing', to: '/billing', icon: CreditCard },
  ],
  GUARD: [
    { label: 'Console', to: '/dashboard/guard', icon: LayoutDashboard },
    { label: 'Check-In', to: '/visitors/entry', icon: QrCode },
    { label: 'Logs', to: '/visitors/logs', icon: ClipboardList },
    { label: 'Parcels', to: '/parcels', icon: Package },
  ],
  STAFF: [
    { label: 'Tasks', to: '/dashboard/staff', icon: LayoutDashboard },
    { label: 'Orders', to: '/complaints', icon: MessageSquareWarning },
    { label: 'Staff', to: '/staff', icon: Wrench },
    { label: 'Parcels', to: '/parcels', icon: Package },
  ],
};
