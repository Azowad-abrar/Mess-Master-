export interface Member {
  id: string;
  name: string;
  phone: string;
  avatarColor: string;
  roomNumber: string;
}

export interface Deposit {
  id: string;
  memberId: string;
  amount: number;
  date: string;
  note?: string;
}

export interface MealEntry {
  id: string;
  memberId: string;
  date: string;
  breakfast: number;
  lunch: number;
  dinner: number;
}

export interface Expense {
  id: string;
  memberId: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
}

export enum ExpenseCategory {
  UTILITY = 'Shared Utility',
  PERSONAL_UTILITY = 'Private Utility',
  RENT = 'Home Rent',
  BAZAAR = 'Bazaar',
  OTHER = 'Other'
}

export interface SummaryData {
  mealCount: number;
  totalCost: number;
  deposit: number;
  balance: number;
}

export type TabType = 'dashboard' | 'members' | 'meals' | 'dues' | 'expenses' | 'profile' | 'newMonth';

export interface MonthSnapshot {
  monthKey: string;
  monthLabel: string;
  createdAt: string;
  members: Member[];
  deposits: Deposit[];
  expenses: Expense[];
  mealEntries: MealEntry[];
}
