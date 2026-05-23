import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  ChefHat, 
  ReceiptIndianRupee,
  ShoppingBag,
  Zap,
  Package,
  CircleEllipsis,
  Home,
  RotateCcw,
  UserCheck,
  User
} from 'lucide-react';
import { ExpenseCategory } from './types';

export const AVATAR_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-emerald-500', 
  'bg-rose-500', 'bg-amber-500', 'bg-indigo-500', 
  'bg-cyan-500', 'bg-orange-500'
];

export const NAVIGATION_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Community', icon: Users },
  { id: 'meals', label: 'Meal Tracker', icon: ChefHat },
  { id: 'dues', label: 'Bills & Rent', icon: Home },
  { id: 'expenses', label: 'Finance', icon: ReceiptIndianRupee },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'newMonth', label: 'Month Manager', icon: RotateCcw },
];

export const CATEGORY_ICONS: Record<ExpenseCategory, React.ReactNode> = {
  [ExpenseCategory.UTILITY]: <Zap size={14} />,
  [ExpenseCategory.PERSONAL_UTILITY]: <UserCheck size={14} />,
  [ExpenseCategory.RENT]: <Home size={14} />,
  [ExpenseCategory.BAZAAR]: <Package size={14} />,
  [ExpenseCategory.OTHER]: <CircleEllipsis size={14} />,
};

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.UTILITY]: 'text-amber-600 bg-amber-50',
  [ExpenseCategory.PERSONAL_UTILITY]: 'text-cyan-600 bg-cyan-50',
  [ExpenseCategory.RENT]: 'text-violet-600 bg-violet-50',
  [ExpenseCategory.BAZAAR]: 'text-blue-600 bg-blue-50',
  [ExpenseCategory.OTHER]: 'text-slate-600 bg-slate-50',
};
