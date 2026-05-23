import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Users, 
  ReceiptIndianRupee, 
  Trash2, 
  CheckCircle2, 
  Wallet,
  ArrowDownCircle,
  Plus,
  Minus,
  History,
  Calendar,
  Coffee,
  Sun,
  Moon,
  TrendingUp,
  AlertCircle,
  Menu,
  X,
  Search,
  ChevronRight,
  PieChart as PieChartIcon,
  Download,
  ChefHat,
  ShoppingBag,
  Pencil,
  RotateCcw,
  Home,
  Info,
  MapPin,
  Scale,
  User,
  CreditCard,
  DollarSign,
  Save
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Cell,
  Pie
} from 'recharts';
import { 
  Member, 
  Deposit, 
  MealEntry, 
  Expense, 
  ExpenseCategory, 
  TabType, 
  SummaryData, 
  MonthSnapshot 
} from './types';
import { 
  NAVIGATION_ITEMS, 
  AVATAR_COLORS, 
  CATEGORY_COLORS, 
  CATEGORY_ICONS 
} from './constants';

const App: React.FC = () => {
  // --- Initialization & State Persistence ---
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const expenseFormRef = useRef<HTMLFormElement>(null);
  
  // State for Bulk Meal Entry
  const [selectedMealDate, setSelectedMealDate] = useState(new Date().toISOString().split('T')[0]);
  const [tempMealStates, setTempMealStates] = useState<Record<string, {b: number, l: number, d: number}>>({});
  const [selectedReportMonth, setSelectedReportMonth] = useState<string>('current');
  const [historyMemberId, setHistoryMemberId] = useState<string | null>(null);
  const [profileMemberId, setProfileMemberId] = useState<string | null>(null);
  const [profileRentAmount, setProfileRentAmount] = useState<string>('');
  const [utilityMemberMode, setUtilityMemberMode] = useState<'all' | 'custom'>('all');
  const [financeRentMemberId, setFinanceRentMemberId] = useState<string>('');
  const [financeUtilityMemberId, setFinanceUtilityMemberId] = useState<string>('');
  const [financeUtilityBillKey, setFinanceUtilityBillKey] = useState<string>('');

  const [members, setMembers] = useState<Member[]>(() => {
    const saved = localStorage.getItem('mm_members');
    return saved ? JSON.parse(saved) : [];
  });

  const [deposits, setDeposits] = useState<Deposit[]>(() => {
    const saved = localStorage.getItem('mm_deposits');
    return saved ? JSON.parse(saved) : [];
  });

  const [mealEntries, setMealEntries] = useState<MealEntry[]>(() => {
    const saved = localStorage.getItem('mm_meals');
    return saved ? JSON.parse(saved) : [];
  });

  const [monthHistory, setMonthHistory] = useState<MonthSnapshot[]>(() => {
    const saved = localStorage.getItem('mm_months');
    return saved ? JSON.parse(saved) : [];
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('mm_expenses');
    return saved ? JSON.parse(saved) : [];
  });

  // --- Effects for Persistence ---
  useEffect(() => localStorage.setItem('mm_members', JSON.stringify(members)), [members]);
  useEffect(() => localStorage.setItem('mm_deposits', JSON.stringify(deposits)), [deposits]);
  useEffect(() => localStorage.setItem('mm_meals', JSON.stringify(mealEntries)), [mealEntries]);
  useEffect(() => localStorage.setItem('mm_expenses', JSON.stringify(expenses)), [expenses]);
  useEffect(() => localStorage.setItem('mm_months', JSON.stringify(monthHistory)), [monthHistory]);

  // Initializing Temp Meal States when date changes or tab changes
  useEffect(() => {
    if (activeTab === 'meals') {
      const initial: Record<string, {b: number, l: number, d: number}> = {};
      members.forEach(m => {
        const existing = mealEntries.find(e => e.memberId === m.id && e.date === selectedMealDate);
        initial[m.id] = existing 
          ? { b: existing.breakfast, l: existing.lunch, d: existing.dinner }
          : { b: 0, l: 0, d: 0 };
      });
      setTempMealStates(initial);
    }
  }, [activeTab, selectedMealDate, members, mealEntries]);

  // --- Core Accounting Logic ---
  const totalMealExpenses = useMemo(() => 
    expenses
      .filter(e => [ExpenseCategory.BAZAAR, ExpenseCategory.OTHER].includes(e.category))
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [expenses]);

  const totalUtilityExpenses = useMemo(() => 
    expenses
      .filter(e => e.category === ExpenseCategory.UTILITY)
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [expenses]);

  const totalDeposits = useMemo(() => deposits.reduce((acc, curr) => acc + curr.amount, 0), [deposits]);
  const totalMealsCount = useMemo(() => mealEntries.reduce((acc, entry) => acc + entry.breakfast + entry.lunch + entry.dinner, 0), [mealEntries]);
  
  const mealRate = useMemo(() => {
    if (totalMealsCount === 0) return "0.00";
    return (totalMealExpenses / totalMealsCount).toFixed(2);
  }, [totalMealExpenses, totalMealsCount]);

  const utilityPerHead = useMemo(() => {
    if (members.length === 0) return 0;
    return totalUtilityExpenses / members.length;
  }, [totalUtilityExpenses, members.length]);

  const isRentDueEntry = (e: Expense) => e.category === ExpenseCategory.RENT && e.description === 'House Rent Due';
  const isMemberDueEntry = (e: Expense) => isRentDueEntry(e) || e.category === ExpenseCategory.PERSONAL_UTILITY;
  const isHouseExpenseEntry = (e: Expense) =>
    [ExpenseCategory.UTILITY, ExpenseCategory.BAZAAR, ExpenseCategory.OTHER].includes(e.category);

  const memberStats = useMemo(() => {
    return members.map(m => {
      const memDeposits = deposits.filter(d => d.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
      const memExpensesPaid = expenses.filter(e => e.memberId === m.id && isHouseExpenseEntry(e)).reduce((acc, curr) => acc + curr.amount, 0);
      const totalCredit = memDeposits + memExpensesPaid;
      const memMeals = mealEntries.filter(me => me.memberId === m.id).reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0);
      const sharedMealCost = memMeals * parseFloat(mealRate);
      const sharedUtilityCost = utilityPerHead;
      const memRentDue = expenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRentPaid = expenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRent = memRentDue - memRentPaid;
      const memPersonalBill = expenses.filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY && e.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
      const totalDebit = sharedMealCost + sharedUtilityCost + memRent + memPersonalBill;

      return {
        ...m,
        totalDeposit: memDeposits,
        totalExpensesPaid: memExpensesPaid,
        totalMeals: memMeals,
        sharedMealCost,
        sharedUtilityCost,
        totalRent: memRent,
        totalPersonalBill: memPersonalBill,
        totalDebit,
        totalCredit,
        balance: totalCredit - totalDebit
      };
    });
  }, [members, deposits, mealEntries, mealRate, utilityPerHead, expenses]);

  const currentMonthDate = new Date();
  const currentMonthKey = `${currentMonthDate.getFullYear()}-${String(currentMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthLabel = currentMonthDate.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const reportSnapshot = selectedReportMonth === 'current'
    ? undefined
    : monthHistory.find(m => m.monthKey === selectedReportMonth);

  const reportMonthLabel = reportSnapshot?.monthLabel || currentMonthLabel;
  const reportMembers = reportSnapshot?.members || members;
  const reportDeposits = reportSnapshot?.deposits || deposits;
  const reportExpenses = reportSnapshot?.expenses || expenses;
  const reportMealEntries = reportSnapshot?.mealEntries || mealEntries;

  const reportMealExpenses = useMemo(() => 
    reportExpenses
      .filter(e => [ExpenseCategory.BAZAAR, ExpenseCategory.OTHER].includes(e.category))
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [reportExpenses]);

  const reportUtilityExpenses = useMemo(() => 
    reportExpenses
      .filter(e => e.category === ExpenseCategory.UTILITY)
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [reportExpenses]);

  const reportDepositsTotal = useMemo(() => reportDeposits.reduce((acc, curr) => acc + curr.amount, 0), [reportDeposits]);
  const reportMealsCount = useMemo(() => reportMealEntries.reduce((acc, entry) => acc + entry.breakfast + entry.lunch + entry.dinner, 0), [reportMealEntries]);

  const reportMealRate = useMemo(() => {
    if (reportMealsCount === 0) return "0.00";
    return (reportMealExpenses / reportMealsCount).toFixed(2);
  }, [reportMealExpenses, reportMealsCount]);

  const reportUtilityPerHead = useMemo(() => {
    if (reportMembers.length === 0) return 0;
    return reportUtilityExpenses / reportMembers.length;
  }, [reportUtilityExpenses, reportMembers.length]);

  const reportExpenseByCategory = useMemo(() => {
    const data: Record<string, number> = {};
    reportExpenses.filter(isHouseExpenseEntry).forEach(e => {
      data[e.category] = (data[e.category] || 0) + e.amount;
    });
    return data;
  }, [reportExpenses]);

  const reportRentDue = useMemo(() => {
    const due = reportExpenses.filter(e => e.category === ExpenseCategory.RENT && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
    const paid = reportExpenses.filter(e => e.category === ExpenseCategory.RENT && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
    return due - paid;
  }, [reportExpenses]);

  const reportTotalExpenses = useMemo(() => reportExpenses.filter(isHouseExpenseEntry).reduce((acc, curr) => acc + curr.amount, 0), [reportExpenses]);

  const isInCurrentMonth = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.getFullYear() === currentMonthDate.getFullYear() && d.getMonth() === currentMonthDate.getMonth();
  };

  const currentMonthDeposits = useMemo(() => deposits.filter(d => isInCurrentMonth(d.date)), [deposits]);
  const currentMonthExpenses = useMemo(() => expenses.filter(e => isInCurrentMonth(e.date)), [expenses]);
  const currentMonthActualExpenses = useMemo(() => currentMonthExpenses.filter(isHouseExpenseEntry), [currentMonthExpenses]);
  const currentMonthMeals = useMemo(() => mealEntries.filter(m => isInCurrentMonth(m.date)), [mealEntries]);

  const currentMonthMealExpenses = useMemo(() =>
    currentMonthExpenses
      .filter(e => [ExpenseCategory.BAZAAR, ExpenseCategory.OTHER].includes(e.category))
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [currentMonthExpenses]);

  const currentMonthUtilityExpenses = useMemo(() =>
    currentMonthExpenses
      .filter(e => e.category === ExpenseCategory.UTILITY)
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [currentMonthExpenses]);

  const currentMonthMemberUtilityDue = useMemo(() =>
    currentMonthExpenses
      .filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY)
      .reduce((acc, curr) => acc + curr.amount, 0)
  , [currentMonthExpenses]);

  const currentMonthDepositsTotal = useMemo(() => currentMonthDeposits.reduce((acc, curr) => acc + curr.amount, 0), [currentMonthDeposits]);
  const currentMonthTotalExpenses = useMemo(() => currentMonthActualExpenses.reduce((acc, curr) => acc + curr.amount, 0), [currentMonthActualExpenses]);
  const currentMonthMealsCount = useMemo(() => currentMonthMeals.reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0), [currentMonthMeals]);

  const currentMonthMealRate = useMemo(() => {
    if (currentMonthMealsCount === 0) return "0.00";
    return (currentMonthMealExpenses / currentMonthMealsCount).toFixed(2);
  }, [currentMonthMealExpenses, currentMonthMealsCount]);

  const currentMonthUtilityPerHead = useMemo(() => {
    if (members.length === 0) return 0;
    return currentMonthUtilityExpenses / members.length;
  }, [currentMonthUtilityExpenses, members.length]);

  const currentRentDueByMember = useMemo(() => {
    const dues: Record<string, number> = {};
    members.forEach(m => {
      const rentDue = currentMonthExpenses
        .filter(e => e.memberId === m.id && e.category === ExpenseCategory.RENT && e.description === 'House Rent Due')
        .reduce((acc, curr) => acc + curr.amount, 0);
      const rentPaid = currentMonthExpenses
        .filter(e => e.memberId === m.id && e.category === ExpenseCategory.RENT && e.description !== 'House Rent Due')
        .reduce((acc, curr) => acc + curr.amount, 0);
      dues[m.id] = Math.max(0, rentDue - rentPaid);
    });
    return dues;
  }, [members, currentMonthExpenses]);

  const currentUtilityBillsByMember = useMemo(() => {
    const grouped: Record<string, Array<{ key: string; description: string; due: number }>> = {};

    members.forEach(m => {
      const billTotals = new Map<string, number>();
      currentMonthExpenses
        .filter(e => e.memberId === m.id && e.category === ExpenseCategory.PERSONAL_UTILITY)
        .forEach(e => {
          const key = e.description || 'Fixed Utility Due';
          billTotals.set(key, (billTotals.get(key) || 0) + e.amount);
        });

      grouped[m.id] = Array.from(billTotals.entries())
        .map(([description, due]) => ({ key: description, description, due: Math.max(0, due) }))
        .filter(bill => bill.due > 0)
        .sort((a, b) => a.description.localeCompare(b.description));
    });

    return grouped;
  }, [members, currentMonthExpenses]);

  const currentRoomRentHistory = useMemo(() => {
    return currentMonthExpenses
      .filter(isRentDueEntry)
      .map(expense => ({
        ...expense,
        member: members.find(m => m.id === expense.memberId)
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [currentMonthExpenses, members]);

  const currentSharedBillHistory = useMemo(() => {
    const grouped = new Map<string, { date: string; description: string; amount: number; memberIds: Set<string> }>();

    currentMonthExpenses
      .filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY && e.amount > 0)
      .forEach(expense => {
        const description = expense.description || 'Fixed Utility Due';
        const key = `${expense.date}-${description}`;
        const existing = grouped.get(key) || {
          date: expense.date,
          description,
          amount: 0,
          memberIds: new Set<string>()
        };

        existing.amount += expense.amount;
        existing.memberIds.add(expense.memberId);
        grouped.set(key, existing);
      });

    return Array.from(grouped.values())
      .map(bill => ({
        ...bill,
        memberCount: bill.memberIds.size,
        perMemberShare: bill.memberIds.size ? bill.amount / bill.memberIds.size : 0,
        memberNames: Array.from(bill.memberIds)
          .map(memberId => members.find(m => m.id === memberId)?.name)
          .filter(Boolean)
          .join(', ')
      }))
      .sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description));
  }, [currentMonthExpenses, members]);

  const currentPaymentHistory = useMemo(() => {
    return currentMonthExpenses
      .filter(e =>
        (e.category === ExpenseCategory.RENT && e.description !== 'House Rent Due') ||
        (e.category === ExpenseCategory.PERSONAL_UTILITY && e.amount < 0)
      )
      .map(expense => ({
        ...expense,
        amountPaid: Math.abs(expense.amount),
        type: expense.category === ExpenseCategory.RENT ? 'Rent Payment' : 'Utility Payment',
        member: members.find(m => m.id === expense.memberId)
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [currentMonthExpenses, members]);

  const currentMonthTopCategory = useMemo(() => {
    const totals: Record<string, number> = {};
    currentMonthActualExpenses.forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    return entries.length ? { name: entries[0][0], amount: entries[0][1] } : null;
  }, [currentMonthActualExpenses]);

  const currentMonthRecentExpenses = useMemo(() => {
    return currentMonthActualExpenses.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  }, [currentMonthActualExpenses]);

  const currentCarryForwardTotals = useMemo(() => {
    const carry = deposits.filter(d => d.note?.includes('Carry forward') && isInCurrentMonth(d.date));
    const credit = carry.filter(d => d.amount > 0).reduce((acc, curr) => acc + curr.amount, 0);
    const due = carry.filter(d => d.amount < 0).reduce((acc, curr) => acc + Math.abs(curr.amount), 0);
    const net = credit - due;
    return { credit, due, net };
  }, [deposits]);

  const topSpenders = useMemo(() => {
    const totals = members.map(m => {
      const paid = currentMonthActualExpenses.filter(e => e.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
      return { ...m, paid };
    });
    return totals.filter(t => t.paid > 0).sort((a, b) => b.paid - a.paid).slice(0, 3);
  }, [members, currentMonthActualExpenses]);

  const topDue = useMemo(() => {
    return memberStats
      .filter(s => s.balance < 0)
      .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
      .slice(0, 3);
  }, [memberStats]);

  const topCredit = useMemo(() => {
    return memberStats
      .filter(s => s.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 3);
  }, [memberStats]);

  const carryForwardTotals = useMemo(() => {
    const carry = reportDeposits.filter(d => d.note?.includes('Carry forward'));
    const credit = carry.filter(d => d.amount > 0).reduce((acc, curr) => acc + curr.amount, 0);
    const due = carry.filter(d => d.amount < 0).reduce((acc, curr) => acc + Math.abs(curr.amount), 0);
    const net = credit - due;
    return { credit, due, net };
  }, [reportDeposits]);

  const reportMemberStats = useMemo(() => {
    return reportMembers.map(m => {
      const memDeposits = reportDeposits.filter(d => d.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
      const memExpensesPaid = reportExpenses.filter(e => e.memberId === m.id && isHouseExpenseEntry(e)).reduce((acc, curr) => acc + curr.amount, 0);
      const totalCredit = memDeposits + memExpensesPaid;
      const memMeals = reportMealEntries.filter(me => me.memberId === m.id).reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0);
      const sharedMealCost = memMeals * parseFloat(reportMealRate);
      const sharedUtilityCost = reportUtilityPerHead;
      const memRentDue = reportExpenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRentPaid = reportExpenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRent = memRentDue - memRentPaid;
      const memPersonalBill = reportExpenses.filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY && e.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
      const totalDebit = sharedMealCost + sharedUtilityCost + memRent + memPersonalBill;
      
      return {
        ...m,
        totalDeposit: memDeposits,
        totalExpensesPaid: memExpensesPaid,
        totalMeals: memMeals,
        sharedMealCost,
        sharedUtilityCost,
        totalRent: memRent,
        totalPersonalBill: memPersonalBill,
        totalDebit,
        totalCredit,
        balance: totalCredit - totalDebit
      };
    });
  }, [reportMembers, reportDeposits, reportMealEntries, reportMealRate, reportUtilityPerHead, reportExpenses]);

  const historyMonths = useMemo(() => {
    const current = {
      monthKey: currentMonthKey,
      monthLabel: currentMonthLabel,
      createdAt: currentMonthDate.toISOString(),
      members,
      deposits,
      expenses,
      mealEntries
    };
    return [current, ...monthHistory];
  }, [currentMonthKey, currentMonthLabel, currentMonthDate, members, deposits, expenses, mealEntries, monthHistory]);

  const computeMonthSummary = (month: MonthSnapshot) => {
    const totalMealExpenses = month.expenses
      .filter(e => [ExpenseCategory.BAZAAR, ExpenseCategory.OTHER].includes(e.category))
      .reduce((acc, curr) => acc + curr.amount, 0);
    const totalMealsCount = month.mealEntries.reduce((acc, entry) => acc + entry.breakfast + entry.lunch + entry.dinner, 0);
    const mealRate = totalMealsCount === 0 ? 0 : totalMealExpenses / totalMealsCount;
    const totalUtilityExpenses = month.expenses
      .filter(e => e.category === ExpenseCategory.UTILITY)
      .reduce((acc, curr) => acc + curr.amount, 0);
    const utilityPerHead = month.members.length === 0 ? 0 : totalUtilityExpenses / month.members.length;
    return { mealRate, utilityPerHead };
  };

  const memberHistory = useMemo(() => {
    if (!historyMemberId) return [] as Array<{month: MonthSnapshot; member: Member; totals: any; deposits: Deposit[]; expenses: Expense[]; meals: MealEntry[]}>;

    return historyMonths
      .map(month => {
        const member = month.members.find(m => m.id === historyMemberId);
        if (!member) return null;
        const { mealRate, utilityPerHead } = computeMonthSummary(month);
        const depositsForMember = month.deposits.filter(d => d.memberId === historyMemberId);
        const expensesForMember = month.expenses.filter(e => e.memberId === historyMemberId);
        const mealsForMember = month.mealEntries.filter(me => me.memberId === historyMemberId);
        const totalDeposit = depositsForMember.reduce((acc, curr) => acc + curr.amount, 0);
        const totalExpensesPaid = expensesForMember.filter(isHouseExpenseEntry).reduce((acc, curr) => acc + curr.amount, 0);
        const totalMeals = mealsForMember.reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0);
        const sharedMealCost = totalMeals * mealRate;
        const totalRentDue = expensesForMember.filter(e => e.category === ExpenseCategory.RENT && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
        const totalRentPaid = expensesForMember.filter(e => e.category === ExpenseCategory.RENT && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
        const totalRent = totalRentDue - totalRentPaid;
        const totalPersonalBill = expensesForMember.filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY).reduce((acc, curr) => acc + curr.amount, 0);
        const sharedUtilityCost = utilityPerHead;
        const totalDebit = sharedMealCost + sharedUtilityCost + totalRent + totalPersonalBill;
        const totalCredit = totalDeposit + totalExpensesPaid;
        const balance = totalCredit - totalDebit;
        return {
          month,
          member,
          totals: {
            totalDeposit,
            totalExpensesPaid,
            totalMeals,
            sharedMealCost,
            sharedUtilityCost,
            totalRent,
            totalPersonalBill,
            totalDebit,
            totalCredit,
            balance
          },
          deposits: depositsForMember,
          expenses: expensesForMember,
          meals: mealsForMember
        };
      })
      .filter(Boolean)
      .sort((a, b) => b!.month.createdAt.localeCompare(a!.month.createdAt)) as any;
  }, [historyMemberId, historyMonths]);

  const profileHistory = useMemo(() => {
    if (!profileMemberId) return [] as Array<{month: MonthSnapshot; member: Member; totals: any; deposits: Deposit[]; expenses: Expense[]; meals: MealEntry[]}>;

    return historyMonths
      .map(month => {
        const member = month.members.find(m => m.id === profileMemberId);
        if (!member) return null;
        const { mealRate, utilityPerHead } = computeMonthSummary(month);
        const depositsForMember = month.deposits.filter(d => d.memberId === profileMemberId);
        const expensesForMember = month.expenses.filter(e => e.memberId === profileMemberId);
        const mealsForMember = month.mealEntries.filter(me => me.memberId === profileMemberId);
        const totalDeposit = depositsForMember.reduce((acc, curr) => acc + curr.amount, 0);
        const totalExpensesPaid = expensesForMember.filter(isHouseExpenseEntry).reduce((acc, curr) => acc + curr.amount, 0);
        const totalMeals = mealsForMember.reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0);
        const sharedMealCost = totalMeals * mealRate;
        const totalRentDue = expensesForMember.filter(e => e.category === ExpenseCategory.RENT && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
        const totalRentPaid = expensesForMember.filter(e => e.category === ExpenseCategory.RENT && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
        const totalRent = totalRentDue - totalRentPaid;
        const totalPersonalBill = expensesForMember.filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY).reduce((acc, curr) => acc + curr.amount, 0);
        const sharedUtilityCost = utilityPerHead;
        const totalDebit = sharedMealCost + sharedUtilityCost + totalRent + totalPersonalBill;
        const totalCredit = totalDeposit + totalExpensesPaid;
        const balance = totalCredit - totalDebit;
        return {
          month,
          member,
          totals: {
            totalDeposit,
            totalExpensesPaid,
            totalMeals,
            sharedMealCost,
            sharedUtilityCost,
            totalRent,
            totalPersonalBill,
            totalDebit,
            totalCredit,
            balance
          },
          deposits: depositsForMember,
          expenses: expensesForMember,
          meals: mealsForMember
        };
      })
      .filter(Boolean)
      .sort((a, b) => b!.month.createdAt.localeCompare(a!.month.createdAt)) as any;
  }, [profileMemberId, historyMonths]);

  const profileTotals = useMemo(() => {
    const base = {
      totalDeposit: 0,
      totalExpensesPaid: 0,
      totalMeals: 0,
      sharedMealCost: 0,
      sharedUtilityCost: 0,
      totalRent: 0,
      totalPersonalBill: 0,
      totalDebit: 0,
      totalCredit: 0,
      balance: 0
    };
    profileHistory.forEach(h => {
      base.totalDeposit += h.totals.totalDeposit;
      base.totalExpensesPaid += h.totals.totalExpensesPaid;
      base.totalMeals += h.totals.totalMeals;
      base.sharedMealCost += h.totals.sharedMealCost;
      base.sharedUtilityCost += h.totals.sharedUtilityCost;
      base.totalRent += h.totals.totalRent;
      base.totalPersonalBill += h.totals.totalPersonalBill;
      base.totalDebit += h.totals.totalDebit;
      base.totalCredit += h.totals.totalCredit;
      base.balance += h.totals.balance;
    });
    return base;
  }, [profileHistory]);

  const profilePaymentStatement = useMemo(() => {
    return profileHistory
      .flatMap(({ month, deposits }) =>
        deposits.map(d => ({
          id: d.id,
          monthLabel: month.monthLabel,
          date: d.date,
          amount: d.amount,
          note: d.note?.trim() || 'Member Payment'
        }))
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [profileHistory]);

  // Group history by date
  const groupedMeals = useMemo(() => {
    const groups: Record<string, MealEntry[]> = {};
    mealEntries.forEach(entry => {
      if (!groups[entry.date]) groups[entry.date] = [];
      groups[entry.date].push(entry);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [mealEntries]);

  // Fix for categoryData error: Calculated category distribution for PieChart
  const categoryData = useMemo(() => {
    const data: Record<string, number> = {};
    expenses.filter(isHouseExpenseEntry).forEach(e => {
      data[e.category] = (data[e.category] || 0) + e.amount;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  // Fix for membersByRoom error: Grouped members by roomNumber for UI visualization
  const membersByRoom = useMemo(() => {
    const rooms: Record<string, Member[]> = {};
    members.forEach(m => {
      if (!rooms[m.roomNumber]) rooms[m.roomNumber] = [];
      rooms[m.roomNumber].push(m);
    });
    return rooms;
  }, [members]);

  // --- Handlers ---
  const handleSetRent = (memberId: string, amount: number) => {
    if (!amount || amount <= 0) return;
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, rentAmount: amount } : m));

    const date = new Date().toISOString().split('T')[0];
    setExpenses(prev => {
      const idx = prev.findIndex(e => e.memberId === memberId && e.category === ExpenseCategory.RENT && e.description === 'House Rent Due' && isInCurrentMonth(e.date));
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], amount, date };
        return next;
      }
      return [...prev, { id: Date.now().toString() + '-rent', memberId, amount, category: ExpenseCategory.RENT, description: 'House Rent Due', date }];
    });
  };

  const handleSetFixedRent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const memberId = fd.get('memberId') as string;
    const amount = Number(fd.get('amount'));

    if (!memberId || !amount || amount <= 0) return;

    handleSetRent(memberId, amount);
    e.currentTarget.reset();
  };

  const handleDeclareMemberUtility = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const memberIds = utilityMemberMode === 'all'
      ? members.map(m => m.id)
      : fd.getAll('memberIds') as string[];
    const amount = Number(fd.get('amount'));
    const description = ((fd.get('description') as string) || 'Fixed Utility').trim();
    const date = fd.get('date') as string;

    if (memberIds.length === 0 || !amount || amount <= 0 || !date) return;

    const memberShare = amount / memberIds.length;
    const timestamp = Date.now().toString();

    setExpenses(prev => [
      ...prev,
      ...memberIds.map((memberId, index) => ({
        id: `${timestamp}-member-utility-${index}`,
        memberId,
        amount: memberShare,
        category: ExpenseCategory.PERSONAL_UTILITY,
        description: description || 'Fixed Utility Due',
        date
      }))
    ]);
    e.currentTarget.reset();
  };

  const handleDownloadPaymentStatement = () => {
    const member = members.find(m => m.id === profileMemberId);
    if (!member || profilePaymentStatement.length === 0) return;

    const rows = [
      ['Member', member.name],
      ['Room', member.roomNumber],
      ['Total Paid', profileTotals.totalDeposit.toFixed(2)],
      [],
      ['Date', 'Month', 'Note', 'Amount BDT'],
      ...profilePaymentStatement.map(payment => [
        payment.date,
        payment.monthLabel,
        payment.note,
        payment.amount.toFixed(2)
      ])
    ];
    const csv = rows
      .map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${member.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}-payment-statement.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleStartNewMonth = () => {

    if (monthHistory.some(m => m.monthKey === currentMonthKey)) {
      alert('This month is already archived. You can start a new month when the calendar month changes.');
      return;
    }
    const proceed = window.confirm('Start a new month? This will archive current deposits, expenses, and meals, then reset them to zero and carry forward balances.');
    if (!proceed) return;

    const baseKey = currentMonthKey;
    let monthKey = baseKey;

    const snapshot: MonthSnapshot = {
      monthKey,
      monthLabel: currentMonthLabel,
      createdAt: new Date().toISOString(),
      members,
      deposits,
      expenses,
      mealEntries
    };

    const carryDate = new Date().toISOString().split('T')[0];
    const carryNote = `Carry forward from ${currentMonthLabel}`;
    const carryDeposits = members
      .map(m => {
        const memDeposits = deposits.filter(d => d.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
        const memExpensesPaid = expenses.filter(e => e.memberId === m.id && isHouseExpenseEntry(e)).reduce((acc, curr) => acc + curr.amount, 0);
        const totalCredit = memDeposits + memExpensesPaid;
        const memMeals = mealEntries.filter(me => me.memberId === m.id).reduce((acc, curr) => acc + curr.breakfast + curr.lunch + curr.dinner, 0);
        const sharedMealCost = memMeals * parseFloat(mealRate);
        const sharedUtilityCost = utilityPerHead;
        const memRentDue = expenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description === 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRentPaid = expenses.filter(e => e.category === ExpenseCategory.RENT && e.memberId === m.id && e.description !== 'House Rent Due').reduce((acc, curr) => acc + curr.amount, 0);
      const memRent = memRentDue - memRentPaid;
        const memPersonalBill = expenses.filter(e => e.category === ExpenseCategory.PERSONAL_UTILITY && e.memberId === m.id).reduce((acc, curr) => acc + curr.amount, 0);
        const totalDebit = sharedMealCost + sharedUtilityCost + memRent + memPersonalBill;
        const balance = totalCredit - totalDebit;
        if (Math.abs(balance) < 0.01) return null;
        return {
          id: Date.now().toString() + m.id,
          memberId: m.id,
          amount: balance,
          date: carryDate,
          note: carryNote
        };
      })
      .filter(Boolean) as Deposit[];

    setMonthHistory([snapshot, ...monthHistory]);
    setDeposits(carryDeposits);
    setExpenses([]);
    setMealEntries([]);
    setSelectedReportMonth('current');
  };

  const handleBulkMealSave = () => {
    const newEntries = [...mealEntries.filter(e => e.date !== selectedMealDate)];
    
    Object.entries(tempMealStates).forEach(([memberId, counts]) => {
      newEntries.push({
        id: Date.now().toString() + memberId,
        memberId,
        date: selectedMealDate,
        breakfast: counts.b,
        lunch: counts.l,
        dinner: counts.d
      });
    });

    setMealEntries(newEntries);
    // Visual feedback
    const btn = document.getElementById('save-attendance-btn');
    if (btn) {
      btn.classList.add('bg-emerald-600');
      setTimeout(() => btn.classList.remove('bg-emerald-600'), 1000);
    }
  };

  const adjustMeal = (memberId: string, type: 'b' | 'l' | 'd', delta: number) => {
    setTempMealStates(prev => {
      const current = prev[memberId]?.[type] ?? 0;
      const nextRaw = current + delta;
      const next = Math.max(0, Math.round(nextRaw * 2) / 2);
      return {
        ...prev,
        [memberId]: { ...prev[memberId], [type]: next }
      };
    });
  };

  const handleAddMember = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const phone = formData.get('phone') as string;
    const roomNumber = formData.get('roomNumber') as string;
    if (!name || !roomNumber) return;
    
    const color = AVATAR_COLORS[members.length % AVATAR_COLORS.length];
    const newId = Date.now().toString();
    setMembers([...members, { id: newId, name, phone, avatarColor: color, roomNumber }]);

    e.currentTarget.reset();
  };

  const handleAddDeposit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const amount = Number(fd.get('amount'));
    const memberId = fd.get('memberId') as string;
    const date = fd.get('date') as string || new Date().toISOString().split('T')[0];
    const note = fd.get('note') as string;
    
    if (!amount || !memberId) return;
    setDeposits([...deposits, { id: Date.now().toString(), memberId, amount, date, note }]);
    e.currentTarget.reset();
  };

  const handlePayHomeRent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const memberId = fd.get('memberId') as string;
    const amount = Number(fd.get('amount'));
    const date = fd.get('date') as string;

    if (!memberId || !amount || amount <= 0 || !date) return;

    setExpenses(prev => [
      ...prev,
      {
        id: `${Date.now()}-rent-payment`,
        memberId,
        amount,
        category: ExpenseCategory.RENT,
        description: 'House Rent Payment',
        date
      }
    ]);
    e.currentTarget.reset();
    setFinanceRentMemberId('');
  };

  const handlePayUtilityBill = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const memberId = fd.get('memberId') as string;
    const billKey = fd.get('billKey') as string;
    const amount = Number(fd.get('amount'));
    const date = fd.get('date') as string;

    if (!memberId || !billKey || !amount || amount <= 0 || !date) return;

    setExpenses(prev => [
      ...prev,
      {
        id: `${Date.now()}-utility-payment`,
        memberId,
        amount: -Math.abs(amount),
        category: ExpenseCategory.PERSONAL_UTILITY,
        description: billKey,
        date
      }
    ]);
    e.currentTarget.reset();
    setFinanceUtilityMemberId('');
    setFinanceUtilityBillKey('');
  };

  const handleAddExpense = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const memberId = fd.get('memberId') as string;
    const amount = Number(fd.get('amount'));
    const category = fd.get('category') as ExpenseCategory;
    const rawDescription = fd.get('description') as string;
    const date = fd.get('date') as string;

    if (!memberId || !amount) return;

    const description = category === ExpenseCategory.RENT
      ? (rawDescription?.trim() || 'House Rent Payment')
      : rawDescription;

    if (editingExpenseId) {
      setExpenses(expenses.map(ex => 
        ex.id === editingExpenseId 
        ? { ...ex, memberId, amount, category, description, date } 
        : ex
      ));
      setEditingExpenseId(null);
    } else {
      setExpenses([...expenses, { id: Date.now().toString(), memberId, amount, category, description, date }]);
    }
    
    e.currentTarget.reset();
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpenseId(expense.id);
    if (expenseFormRef.current) {
      const form = expenseFormRef.current;
      (form.elements.namedItem('memberId') as HTMLSelectElement).value = expense.memberId;
      (form.elements.namedItem('description') as HTMLInputElement).value = expense.description;
      (form.elements.namedItem('category') as HTMLSelectElement).value = expense.category;
      (form.elements.namedItem('amount') as HTMLInputElement).value = expense.amount.toString();
      (form.elements.namedItem('date') as HTMLInputElement).value = expense.date;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const PaymentHistoryPanel = () => (
    <div className="panel p-8 rounded-[36px]">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard size={22} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Current Month</p>
            <h3 className="text-xl font-black text-[var(--text)]">Payment History</h3>
          </div>
        </div>
        <div className="badge bg-emerald-50 text-emerald-600">{currentPaymentHistory.length} Payments</div>
      </div>

      {currentPaymentHistory.length === 0 ? (
        <div className="panel-soft rounded-[24px] p-6 text-center">
          <p className="text-sm font-semibold text-[var(--muted)]">No rent or utility payments recorded this month.</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {currentPaymentHistory.map(payment => (
            <div key={payment.id} className="rounded-[24px] bg-[var(--surface-2)] border border-[var(--border)] px-5 py-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-black text-[var(--text)]">{payment.member?.name || 'Unknown Member'}</p>
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em] ${payment.type === 'Rent Payment' ? 'bg-blue-50 text-[var(--primary)]' : 'bg-amber-50 text-amber-600'}`}>
                      {payment.type}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[var(--muted)] mt-1">
                    {payment.date} • Room {payment.member?.roomNumber || 'N/A'} • {payment.description}
                  </p>
                </div>
                <p className="text-lg font-black text-emerald-600 shrink-0">৳{payment.amountPaid.toFixed(0)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );


  const StatCard = ({ title, value, icon: Icon, colorClass }: any) => (
    <div className="card p-6 rounded-[28px] hover:-translate-y-0.5 hover:shadow-xl transition-all duration-300 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
      <div className={`p-3 rounded-2xl ${colorClass} w-fit mb-4 shadow-sm ring-1 ring-black/5`}>
        <Icon size={20} />
      </div>
      <h3 className="text-[10px] font-black uppercase tracking-[0.32em] mb-2 text-[var(--muted)]">{title}</h3>
      <p className="text-3xl font-black tracking-tight text-[var(--text)]">
        {typeof value === 'number' && value > 1000 ? `৳${value.toLocaleString()}` : value}
      </p>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden app-shell">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 w-80 bg-[var(--surface)] border-r border-[var(--border)] z-50 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-[var(--primary)] p-3 rounded-2xl text-white shadow-lg shadow-blue-200">
                <ChefHat size={24} />
              </div>
              <span className="text-xl font-black tracking-tighter text-[var(--text)]">MessMaster<span className="text-[var(--primary)]">.</span></span>
            </div>
            <button className="lg:hidden text-[var(--muted)]" onClick={() => setIsSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 px-5 space-y-2 overflow-y-auto">
            {NAVIGATION_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as TabType);
                  if (item.id === 'profile') setProfileMemberId(null);
                  setIsSidebarOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3.5 px-5 py-4 rounded-2xl transition-all duration-200 group
                  ${activeTab === item.id 
                    ? 'bg-[var(--surface-2)] text-[var(--text)] font-bold shadow-sm border border-[var(--border)]' 
                    : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}
                `}
              >
                <item.icon size={20} className={activeTab === item.id ? 'text-[var(--primary)]' : 'text-slate-400 group-hover:text-[var(--text)]'} />
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
            ))}
          </nav>

        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-[var(--border)] flex items-center px-10 justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 text-[var(--muted)] hover:bg-[var(--surface-2)] rounded-xl" onClick={() => setIsSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <h2 className="text-lg font-black text-[var(--text)] uppercase tracking-tight">
              {NAVIGATION_ITEMS.find(n => n.id === activeTab)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-2xl bg-[var(--primary)] text-white flex items-center justify-center font-bold text-sm shadow-md">MM</div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          {activeTab === 'dashboard' && (
            <div className="max-w-7xl mx-auto space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_0.9fr] gap-6">
                <div className="panel rounded-[32px] p-7 lg:p-8">
                  <p className="text-[10px] font-black uppercase tracking-[0.32em] text-[var(--muted)]">Current Month</p>
                  <h2 className="text-3xl font-black text-[var(--text)] mt-2">{currentMonthLabel}</h2>
                  <p className="text-sm text-[var(--muted)] mt-3 max-w-xl">
                    A simple view of this month’s money, meals, and member balances.
                  </p>
                </div>

                <div className="card rounded-[32px] p-7">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Meal Rate</p>
                      <p className="text-4xl font-black text-[var(--text)] mt-2">৳{currentMonthMealRate}</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                      <ChefHat size={20} />
                    </div>
                  </div>
                  <div className="mt-5 pt-5 border-t border-[var(--border)] flex justify-between text-sm">
                    <span className="text-[var(--muted)]">Meals This Month</span>
                    <span className="font-black text-[var(--text)]">{currentMonthMealsCount.toFixed(1)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard title="Total Deposits" value={currentMonthDepositsTotal} icon={Wallet} colorClass="bg-emerald-100 text-emerald-700" />
                <StatCard title="Total Expenses" value={currentMonthTotalExpenses} icon={ReceiptIndianRupee} colorClass="bg-rose-100 text-rose-700" />
                <StatCard title="Shared Meals" value={totalMealExpenses} icon={ChefHat} colorClass="bg-sky-100 text-sky-700" />
                <StatCard title="House Balance" value={currentMonthDepositsTotal - currentMonthTotalExpenses} icon={TrendingUp} colorClass="bg-amber-100 text-amber-700" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-7 rounded-[32px]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Member Balance</p>
                      <h3 className="font-black text-[var(--text)] mt-2">Due and Credit</h3>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                      <AlertCircle size={18} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-[24px] bg-rose-50 border border-rose-100 p-5">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-rose-500">Members With Due</p>
                      {topDue.length === 0 ? (
                        <p className="text-sm text-[var(--muted)] mt-4">Nobody has due right now.</p>
                      ) : (
                        <div className="space-y-3 mt-4">
                          {topDue.map(m => (
                            <div key={m.id} className="flex justify-between items-center gap-3">
                              <span className="font-semibold text-[var(--text)] truncate">{m.name}</span>
                              <span className="font-black text-rose-600 shrink-0">৳{Math.abs(m.balance).toFixed(0)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-[24px] bg-emerald-50 border border-emerald-100 p-5">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-600">Members With Credit</p>
                      {topCredit.length === 0 ? (
                        <p className="text-sm text-[var(--muted)] mt-4">Nobody has extra credit right now.</p>
                      ) : (
                        <div className="space-y-3 mt-4">
                          {topCredit.map(m => (
                            <div key={m.id} className="flex justify-between items-center gap-3">
                              <span className="font-semibold text-[var(--text)] truncate">{m.name}</span>
                              <span className="font-black text-emerald-600 shrink-0">৳{m.balance.toFixed(0)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="card p-7 rounded-[32px]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Quick Summary</p>
                      <h3 className="font-black text-[var(--text)] mt-2">Month Snapshot</h3>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                      <Calendar size={18} />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-[20px] bg-[var(--surface-2)] border border-[var(--border)] p-4 flex justify-between text-sm">
                      <span className="text-[var(--muted)]">Deposits</span>
                      <span className="font-black text-[var(--text)]">৳{currentMonthDepositsTotal.toFixed(0)}</span>
                    </div>
                    <div className="rounded-[20px] bg-[var(--surface-2)] border border-[var(--border)] p-4 flex justify-between text-sm">
                      <span className="text-[var(--muted)]">Expenses</span>
                      <span className="font-black text-[var(--text)]">৳{currentMonthTotalExpenses.toFixed(0)}</span>
                    </div>
                    <div className="rounded-[20px] bg-[var(--surface-2)] border border-[var(--border)] p-4 flex justify-between text-sm">
                      <span className="text-[var(--muted)]">Carry Forward</span>
                      <span className="font-black text-[var(--text)]">৳{currentCarryForwardTotals.net.toFixed(0)}</span>
                    </div>
                    <div className="rounded-[20px] bg-[var(--surface-2)] border border-[var(--border)] p-4 flex justify-between text-sm">
                      <span className="text-[var(--muted)]">Utility Per Head</span>
                      <span className="font-black text-[var(--text)]">৳{currentMonthUtilityPerHead.toFixed(0)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-7 rounded-[32px]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Rooms</p>
                      <h4 className="font-black text-[var(--text)] mt-2">Room Occupation</h4>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Home size={18} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(membersByRoom).map(([room, occupants]) => (
                      <div key={room} className="rounded-[24px] border border-[var(--border)] bg-[var(--surface-2)] p-4">
                        <p className="text-[10px] font-black text-[var(--muted)] tracking-[0.24em]">ROOM {room}</p>
                        <p className="text-2xl font-black text-[var(--text)] mt-2">{occupants.length}</p>
                        <p className="text-xs text-[var(--muted)] mt-1">Residents</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card p-7 rounded-[32px]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Utilities</p>
                      <h4 className="font-black text-[var(--text)] mt-2">Shared Utility Overview</h4>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <ReceiptIndianRupee size={18} />
                    </div>
                  </div>

                  <div className="rounded-[24px] bg-amber-50 border border-amber-100 p-5">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-amber-800">Total Shared Utility</span>
                      <span className="text-2xl font-black text-amber-700">৳{totalUtilityExpenses.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-4 pt-4 border-t border-amber-100">
                      <span className="text-sm text-amber-800">Per Member</span>
                      <span className="text-lg font-black text-amber-700">৳{utilityPerHead.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-4 text-sm">
                      <span className="text-[var(--muted)]">Active Members</span>
                      <span className="font-black text-[var(--text)]">{members.length}</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'members' && (
            <div className="max-w-6xl mx-auto space-y-10">
              <div className="grid grid-cols-1 gap-8">
                 <div className="panel p-8 rounded-[36px]">
                    <h3 className="text-lg font-black text-[var(--text)] mb-6 flex items-center gap-2"><Plus size={20} className="text-[var(--primary)]"/> New Resident</h3>
                    <form onSubmit={handleAddMember} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <input name="name" placeholder="Full Name" className="input text-sm" required />
                        <input name="roomNumber" placeholder="Room #" className="input text-sm" required />
                      </div>
                      <input name="phone" placeholder="Phone Contact" className="input text-sm" />
                      <button className="w-full btn btn-primary">Register Resident</button>
                    </form>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {members.map(m => (
                   <div key={m.id} className="card p-6 rounded-[32px] group">
                      <div className="flex items-center gap-4 mb-4">
                         <div className={`w-14 h-14 rounded-2xl ${m.avatarColor} text-white flex items-center justify-center font-black text-xl shadow-md`}>
                            {m.name.charAt(0)}
                         </div>
                         <div>
                            <h4 className="font-black text-[var(--text)]">{m.name}</h4>
                            <p className="text-xs font-bold text-[var(--muted)] uppercase tracking-[0.24em]">Room {m.roomNumber}</p>
                         </div>
                      </div>
                      <div className="flex justify-between items-center border-t border-[var(--border)] pt-4">
                         <span className="text-[10px] font-black text-[var(--muted)] uppercase tracking-[0.32em]">{m.phone || 'No Phone'}</span>
                         <div className="flex items-center gap-2">
                           <button
                             onClick={() => {
                               setProfileMemberId(m.id);
                               setActiveTab('profile');
                             }}
                             className="text-[10px] font-black px-3 py-1.5 rounded-full bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]"
                           >
                             View Profile
                           </button>
                           <button onClick={() => setMembers(members.filter(mem => mem.id !== m.id))} className="text-slate-200 hover:text-[var(--danger)] transition-all"><Trash2 size={16}/></button>
                         </div>
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-[var(--text)]">Resident Profile</h3>
                  <p className="text-sm text-[var(--muted)]">{profileMemberId ? 'All-time summary across months' : 'Tap a resident to open their profile'}</p>
                </div>
                {profileMemberId && (
                  <button
                    onClick={() => setProfileMemberId(null)}
                    className="btn btn-secondary text-xs"
                  >
                    All Residents
                  </button>
                )}
              </div>

              {!profileMemberId && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {members.length === 0 ? (
                    <div className="panel p-10 rounded-[36px] text-center md:col-span-2 lg:col-span-3">
                      <p className="text-[var(--muted)] font-semibold">No residents registered yet.</p>
                    </div>
                  ) : (
                    members.map(m => {
                      const stat = memberStats.find(s => s.id === m.id);
                      return (
                        <button
                          key={m.id}
                          onClick={() => setProfileMemberId(m.id)}
                          className="card p-6 rounded-[32px] text-left hover:-translate-y-0.5 hover:shadow-xl transition-all"
                        >
                          <div className="flex items-center gap-4 mb-5">
                            <div className={`w-14 h-14 rounded-2xl ${m.avatarColor} text-white flex items-center justify-center font-black text-xl shadow-md`}>
                              {m.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-black text-[var(--text)] truncate">{m.name}</h4>
                              <p className="text-xs font-bold text-[var(--muted)] uppercase tracking-[0.24em]">Room {m.roomNumber}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
                            <span className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">
                              {stat && stat.balance < 0 ? 'Due' : 'Credit'}
                            </span>
                            <span className={`text-lg font-black ${stat && stat.balance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              ৳{Math.abs(stat?.balance || 0).toFixed(0)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {profileMemberId && (
                <div className="space-y-8">
                  <div className="panel p-6 rounded-[32px] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl ${members.find(m => m.id === profileMemberId)?.avatarColor || 'bg-slate-200'} text-white flex items-center justify-center font-black text-xl shadow-md`}>
                        {(members.find(m => m.id === profileMemberId)?.name || 'R').charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black text-[var(--text)]">{members.find(m => m.id === profileMemberId)?.name}</h4>
                        <p className="text-xs font-bold text-[var(--muted)] uppercase tracking-[0.24em]">Room {members.find(m => m.id === profileMemberId)?.roomNumber}</p>
                        <p className="text-[11px] text-[var(--muted)] font-semibold mt-1">{members.find(m => m.id === profileMemberId)?.phone || 'No Phone'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      
                    </div>
                  </div>
                  <div className="panel p-6 rounded-[32px] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">House Rent</p>
                      <p className="text-sm text-[var(--muted)]">Set the monthly rent due for this resident</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={profileRentAmount}
                        onChange={(e) => setProfileRentAmount(e.target.value)}
                        placeholder="Rent (৳)"
                        className="input text-sm bg-white/90 text-slate-900"
                      />
                      <button
                        className="btn btn-primary text-xs"
                        onClick={() => handleSetRent(profileMemberId, Number(profileRentAmount))}
                      >
                        Save Rent
                      </button>
                    </div>
                  </div>
                  <div className="panel p-6 rounded-[32px]">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Monthly Home Rent</p>
                      <p className="text-sm font-black">
                        <span className={(members.find(m => m.id === profileMemberId)?.rentAmount || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          ৳{members.find(m => m.id === profileMemberId)?.rentAmount || 0}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="card p-6 rounded-[32px]">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Total Deposit</p>
                      <p className="text-3xl font-black mt-3">৳{profileTotals.totalDeposit.toFixed(0)}</p>
                    </div>
                    <div className="card p-6 rounded-[32px]">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Total Meals</p>
                      <p className="text-3xl font-black mt-3">{profileTotals.totalMeals.toFixed(1)}</p>
                      <p className="text-[11px] text-[var(--muted)] font-semibold mt-2">Cost: ৳{profileTotals.sharedMealCost.toFixed(0)}</p>
                    </div>
                    <div className="card p-6 rounded-[32px]">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Overall Balance</p>
                      <p className="text-3xl font-black mt-3">
                        <span className={profileTotals.balance < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          ৳{Math.abs(profileTotals.balance).toFixed(0)}
                        </span>
                      </p>
                      <p className="text-[11px] font-black uppercase tracking-[0.24em] mt-2">
                        <span className={profileTotals.balance < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          {profileTotals.balance < 0 ? 'Due' : 'Credit'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="panel p-6 rounded-[32px]">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Payment Statement</p>
                        <h4 className="text-xl font-black text-[var(--text)] mt-1">Money Paid by This Member</h4>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Total Paid</p>
                          <p className="text-2xl font-black text-emerald-600">৳{profileTotals.totalDeposit.toFixed(0)}</p>
                        </div>
                        <button
                          onClick={handleDownloadPaymentStatement}
                          disabled={profilePaymentStatement.length === 0}
                          className={`btn btn-primary text-xs ${profilePaymentStatement.length === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                        >
                          <Download size={14} /> Download
                        </button>
                      </div>
                    </div>

                    {profilePaymentStatement.length === 0 ? (
                      <div className="panel-soft rounded-[24px] p-6 text-center">
                        <p className="text-sm font-semibold text-[var(--muted)]">No payment records found for this resident.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {profilePaymentStatement.map(payment => (
                          <div key={payment.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[24px] border border-[var(--border)] bg-[var(--surface-2)] px-5 py-4">
                            <div>
                              <p className="font-black text-[var(--text)]">{payment.note}</p>
                              <p className="text-xs font-bold text-[var(--muted)] mt-1">{payment.date} • {payment.monthLabel}</p>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-lg font-black text-emerald-600">৳{payment.amount.toFixed(0)}</p>
                              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Payment</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    {profileHistory.length === 0 && (
                      <div className="panel p-10 rounded-[36px] text-center">
                        <p className="text-[var(--muted)] font-semibold">No history found for this resident.</p>
                      </div>
                    )}
                    {profileHistory.map(({ month, totals }) => (
                      <div key={month.monthKey} className="card p-6 rounded-[32px]">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-black text-[var(--text)]">{month.monthLabel}</h4>
                          <div className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-[0.28em] ${totals.balance < 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {totals.balance < 0 ? 'Due' : 'Credit'}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                          <div className="flex justify-between md:block">
                            <span className="text-[var(--muted)]">Deposits</span>
                            <span className="font-bold">৳{totals.totalDeposit.toFixed(0)}</span>
                          </div>
                          <div className="flex justify-between md:block">
                            <span className="text-[var(--muted)]">Expenses Paid</span>
                            <span className="font-bold">৳{totals.totalExpensesPaid.toFixed(0)}</span>
                          </div>
                          <div className="flex justify-between md:block">
                            <span className="text-[var(--muted)]">Meals</span>
                            <span className="font-bold">{totals.totalMeals.toFixed(1)}</span>
                          </div>
                          <div className="flex justify-between md:block">
                            <span className="text-[var(--muted)]">Balance</span>
                            <span className="font-bold">৳{Math.abs(totals.balance).toFixed(0)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'dues' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="panel p-8 rounded-[36px] lg:col-span-2">
                  <div className="flex items-center gap-4 mb-7">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[var(--primary)] flex items-center justify-center">
                      <Home size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Room Rent</p>
                      <h3 className="text-xl font-black text-[var(--text)]">Declare Rent</h3>
                    </div>
                  </div>
                  <form onSubmit={handleSetFixedRent} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Member</label>
                      <select name="memberId" className="input text-sm" required>
                        <option value="" className="text-slate-900">Choose Member</option>
                        {members.map(m => <option key={m.id} value={m.id} className="text-slate-900">{m.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Monthly Rent</label>
                      <input name="amount" type="number" min="1" placeholder="৳ 0.00" className="input text-sm" required />
                    </div>
                    <button className="w-full btn btn-primary">Declare Room Rent</button>
                  </form>
                </div>

                <div className="panel p-8 rounded-[36px] lg:col-span-3">
                  <div className="flex items-center gap-4 mb-7">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <ReceiptIndianRupee size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Utilities</p>
                      <h3 className="text-xl font-black text-[var(--text)]">Declare Shared Bill</h3>
                    </div>
                  </div>
                  <form onSubmit={handleDeclareMemberUtility} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Bill Name</label>
                        <input name="description" placeholder="Gas, WiFi, Electricity" className="input text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Total Amount</label>
                        <input name="amount" type="number" min="1" placeholder="৳ 0.00" className="input text-sm" required />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Paying Members</label>
                        <span className="badge bg-blue-50 text-[var(--primary)]">
                          {utilityMemberMode === 'all' ? 'All Members' : 'Custom'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 transition-all ${utilityMemberMode === 'all' ? 'border-[var(--primary)] bg-blue-50 shadow-sm' : 'border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--primary)]'}`}>
                          <input
                            type="radio"
                            name="utilityMemberMode"
                            checked={utilityMemberMode === 'all'}
                            onChange={() => setUtilityMemberMode('all')}
                            className="h-4 w-4 accent-blue-600"
                          />
                          <div>
                            <p className="text-sm font-black text-[var(--text)]">All Members</p>
                            <p className="text-xs font-semibold text-[var(--muted)]">Split this bill across everyone</p>
                          </div>
                        </label>
                        <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 transition-all ${utilityMemberMode === 'custom' ? 'border-[var(--primary)] bg-blue-50 shadow-sm' : 'border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--primary)]'}`}>
                          <input
                            type="radio"
                            name="utilityMemberMode"
                            checked={utilityMemberMode === 'custom'}
                            onChange={() => setUtilityMemberMode('custom')}
                            className="h-4 w-4 accent-blue-600"
                          />
                          <div>
                            <p className="text-sm font-black text-[var(--text)]">Choose Members</p>
                            <p className="text-xs font-semibold text-[var(--muted)]">Pick only selected residents</p>
                          </div>
                        </label>
                      </div>

                      {utilityMemberMode === 'custom' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pt-1">
                          {members.map(m => (
                            <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 transition-all hover:border-[var(--primary)] hover:bg-blue-50">
                              <input name="memberIds" type="checkbox" value={m.id} className="h-4 w-4 accent-blue-600" />
                                <div className={`w-9 h-9 rounded-xl ${m.avatarColor} text-white flex items-center justify-center font-black text-xs shadow-sm`}>
                                  {m.name.charAt(0)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-black text-[var(--text)] truncate">{m.name}</p>
                                  <p className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-[0.24em]">Room {m.roomNumber}</p>
                                </div>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-end">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Date</label>
                        <input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="input text-sm" required />
                      </div>
                      <button className="btn btn-primary h-[52px] px-8">Declare Utility Due</button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="panel p-8 rounded-[36px]">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[var(--text)] flex items-center justify-center">
                      <History size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Current Month</p>
                      <h3 className="text-xl font-black text-[var(--text)]">Bills & Rent History</h3>
                    </div>
                  </div>
                  <div className="badge bg-slate-100 text-slate-600">{currentMonthLabel}</div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="panel-soft rounded-[28px] p-5">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Room Rent</p>
                        <h4 className="font-black text-[var(--text)] mt-1">Room Rent History</h4>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">
                        {currentRoomRentHistory.length} Records
                      </span>
                    </div>

                    {currentRoomRentHistory.length === 0 ? (
                      <div className="rounded-[24px] bg-white/70 border border-[var(--border)] p-6 text-center">
                        <p className="text-sm font-semibold text-[var(--muted)]">No room rent declared this month.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {currentRoomRentHistory.map(rent => (
                          <div key={rent.id} className="rounded-[24px] bg-white/80 border border-[var(--border)] px-5 py-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <p className="font-black text-[var(--text)] truncate">{rent.member?.name || 'Unknown Member'}</p>
                                <p className="text-xs font-bold text-[var(--muted)] mt-1">
                                  {rent.date} • Room {rent.member?.roomNumber || 'N/A'}
                                </p>
                              </div>
                              <p className="text-lg font-black text-rose-600 shrink-0">৳{rent.amount.toFixed(0)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="panel-soft rounded-[28px] p-5">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Utilities</p>
                        <h4 className="font-black text-[var(--text)] mt-1">Shared Bill History</h4>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">
                        {currentSharedBillHistory.length} Bills
                      </span>
                    </div>

                    {currentSharedBillHistory.length === 0 ? (
                      <div className="rounded-[24px] bg-white/70 border border-[var(--border)] p-6 text-center">
                        <p className="text-sm font-semibold text-[var(--muted)]">No shared utility bills declared this month.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {currentSharedBillHistory.map(bill => (
                          <div key={`${bill.date}-${bill.description}`} className="rounded-[24px] bg-white/80 border border-[var(--border)] px-5 py-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <p className="font-black text-[var(--text)] truncate">{bill.description}</p>
                                <p className="text-xs font-bold text-[var(--muted)] mt-1">
                                  {bill.date} • {bill.memberCount} {bill.memberCount === 1 ? 'member' : 'members'}
                                </p>
                              </div>
                              <p className="text-lg font-black text-amber-600 shrink-0">৳{bill.amount.toFixed(0)}</p>
                            </div>
                            <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                              <span className="font-semibold text-[var(--muted)] truncate">{bill.memberNames || 'No members'}</span>
                              <span className="font-black text-[var(--text)] shrink-0">৳{bill.perMemberShare.toFixed(0)} each</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'meals' && (
            <div className="max-w-6xl mx-auto space-y-12 pb-20">
               {/* Bulk Entry Roll Call */}
               <div className="panel p-10 rounded-[48px] relative overflow-hidden">
                  <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
                     <div className="flex items-center gap-4">
                        <div className="bg-[var(--primary)] p-4 rounded-3xl text-white shadow-lg shadow-blue-200">
                           <Coffee size={24} />
                        </div>
                        <div>
                           <h3 className="text-xl font-black text-[var(--text)]">House Attendance</h3>
                           <p className="text-sm text-[var(--muted)] font-medium">Record meals for all members at once</p>
                           <p className="text-[11px] text-[var(--muted)] font-semibold">Add guest portions with + for breakfast, lunch, or dinner (0.5 step).</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-4 chip p-2 rounded-3xl">
                        <input 
                           type="date" 
                           value={selectedMealDate} 
                           onChange={(e) => setSelectedMealDate(e.target.value)}
                           className="bg-transparent border-none text-sm font-black text-[var(--text)] outline-none px-4"
                        />
                        <button 
                           id="save-attendance-btn"
                           onClick={handleBulkMealSave}
                           className="btn btn-primary text-sm active:scale-95"
                        >
                           <Save size={16} /> Sync Day
                        </button>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {members.map(m => {
                        const counts = tempMealStates[m.id] || {b: 0, l: 0, d: 0};
                        return (
                           <div key={m.id} className="panel-soft rounded-[32px] p-6 hover:bg-white/70 transition-all">
                              <div className="flex items-center gap-3 mb-6">
                                 <div className={`w-10 h-10 rounded-xl ${m.avatarColor} text-white flex items-center justify-center font-black text-xs shadow-sm`}>{m.name.charAt(0)}</div>
                                 <div className="truncate">
                                    <p className="font-black text-[var(--text)] text-sm truncate">{m.name}</p>
                                    <p className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-[0.3em]">Room {m.roomNumber}</p>
                                 </div>
                              </div>
                              <div className="grid grid-cols-3 gap-3">
                                 <div className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${counts.b > 0 ? 'bg-white shadow-sm' : 'bg-transparent opacity-40'}`}>
                                    <Coffee size={14} className={counts.b > 0 ? 'text-orange-500' : 'text-slate-400'} />
                                    <div className="flex items-center gap-2">
                                       <button
                                          onClick={() => adjustMeal(m.id, 'b', -0.5)}
                                          disabled={counts.b <= 0}
                                          className={`w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all ${counts.b <= 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white'}`}>
                                          <Minus size={12} />
                                       </button>
                                       <span className="text-[10px] font-black">{counts.b.toFixed(1)}</span>
                                       <button
                                          onClick={() => adjustMeal(m.id, 'b', 0.5)}
                                          className="w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all hover:bg-white">
                                          <Plus size={12} />
                                       </button>
                                    </div>
                                 </div>
                                 <div className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${counts.l > 0 ? 'bg-white shadow-sm' : 'bg-transparent opacity-40'}`}>
                                    <Sun size={14} className={counts.l > 0 ? 'text-amber-500' : 'text-slate-400'} />
                                    <div className="flex items-center gap-2">
                                       <button
                                          onClick={() => adjustMeal(m.id, 'l', -0.5)}
                                          disabled={counts.l <= 0}
                                          className={`w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all ${counts.l <= 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white'}`}>
                                          <Minus size={12} />
                                       </button>
                                       <span className="text-[10px] font-black">{counts.l.toFixed(1)}</span>
                                       <button
                                          onClick={() => adjustMeal(m.id, 'l', 0.5)}
                                          className="w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all hover:bg-white">
                                          <Plus size={12} />
                                       </button>
                                    </div>
                                 </div>
                                 <div className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${counts.d > 0 ? 'bg-white shadow-sm' : 'bg-transparent opacity-40'}`}>
                                    <Moon size={14} className={counts.d > 0 ? 'text-indigo-600' : 'text-slate-400'} />
                                    <div className="flex items-center gap-2">
                                       <button
                                          onClick={() => adjustMeal(m.id, 'd', -0.5)}
                                          disabled={counts.d <= 0}
                                          className={`w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all ${counts.d <= 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white'}`}>
                                          <Minus size={12} />
                                       </button>
                                       <span className="text-[10px] font-black">{counts.d.toFixed(1)}</span>
                                       <button
                                          onClick={() => adjustMeal(m.id, 'd', 0.5)}
                                          className="w-6 h-6 rounded-full bg-white/80 text-[var(--text)] shadow-sm flex items-center justify-center transition-all hover:bg-white">
                                          <Plus size={12} />
                                       </button>
                                    </div>
                                 </div>
                              </div>
                           </div>
                        )
                     })}
                  </div>
               </div>

               {/* Grouped History */}
               <div className="space-y-6">
                  <h3 className="font-black text-[var(--muted)] uppercase tracking-[0.35em] text-xs px-4">Consumption History</h3>
                  <div className="space-y-8">
                     {groupedMeals.map(([date, entries]) => {
                        const dailyTotal = entries.reduce((a, b) => a + b.breakfast + b.lunch + b.dinner, 0);
                        return (
                           <div key={date} className="relative">
                              <div className="sticky top-0 z-10 flex items-center gap-4 mb-4">
                                 <div className="bg-[var(--text)] text-white px-4 py-2 rounded-full text-[11px] font-black tracking-[0.28em] uppercase italic shadow-lg">{date}</div>
                                 <div className="h-px bg-[var(--border)] flex-1"></div>
                                 <div className="text-[10px] font-black text-[var(--muted)] uppercase tracking-[0.3em]">{dailyTotal} House Meals</div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                 {entries.map(e => {
                                    const mem = members.find(m => m.id === e.memberId);
                                    const sum = e.breakfast + e.lunch + e.dinner;
                                    return (
                                       <div key={e.id} className="card p-5 rounded-[32px] flex items-center justify-between group">
                                          <div className="flex items-center gap-3">
                                             <div className={`w-10 h-10 rounded-xl ${mem?.avatarColor || 'bg-slate-200'} text-white flex items-center justify-center font-black text-xs shadow-sm`}>{mem?.name.charAt(0)}</div>
                                             <div>
                                                <p className="font-bold text-[var(--text)] text-xs">{mem?.name}</p>
                                                <div className="flex items-center gap-1.5 mt-0.5 opacity-60 scale-90 origin-left">
                                                   <Coffee size={10} className={e.breakfast > 0 ? 'text-orange-500' : 'text-slate-300'} />
                                                   <Sun size={10} className={e.lunch > 0 ? 'text-amber-500' : 'text-slate-300'} />
                                                   <Moon size={10} className={e.dinner > 0 ? 'text-indigo-600' : 'text-slate-300'} />
                                                </div>
                                             </div>
                                          </div>
                                          <div className="text-right">
                                             <p className="text-sm font-black text-[var(--text)]">{sum}</p>
                                             <button onClick={() => setMealEntries(mealEntries.filter(me => me.id !== e.id))} className="text-slate-200 hover:text-[var(--danger)] opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={12}/></button>
                                          </div>
                                       </div>
                                    )
                                 })}
                              </div>
                           </div>
                        )
                     })}
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="panel p-8 rounded-[36px]">
                  <div className="flex items-center gap-4 mb-7">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[var(--primary)] flex items-center justify-center">
                      <Home size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Rent Payment</p>
                      <h3 className="text-xl font-black text-[var(--text)]">Pay Home Rent</h3>
                    </div>
                  </div>

                  <form onSubmit={handlePayHomeRent} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Member Name</label>
                      <select
                        name="memberId"
                        value={financeRentMemberId}
                        onChange={(e) => setFinanceRentMemberId(e.target.value)}
                        className="input text-sm"
                        required
                      >
                        <option value="" className="text-slate-900">Select Member</option>
                        {members.map(m => <option key={m.id} value={m.id} className="text-slate-900">{m.name}</option>)}
                      </select>
                    </div>

                    <div className="card p-5 rounded-[24px]">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Current Rent Due</p>
                      <p className="text-2xl font-black text-rose-600 mt-2">৳{financeRentMemberId ? (currentRentDueByMember[financeRentMemberId] || 0).toFixed(0) : '0'}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Pay Amount</label>
                        <input name="amount" type="number" min="1" placeholder="৳ 0.00" className="input text-sm" required />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Date</label>
                        <input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="input text-sm" required />
                      </div>
                    </div>

                    <button className="w-full btn btn-primary">Pay Home Rent</button>
                  </form>
                </div>

                <div className="panel p-8 rounded-[36px]">
                  <div className="flex items-center gap-4 mb-7">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <ReceiptIndianRupee size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Utility Payment</p>
                      <h3 className="text-xl font-black text-[var(--text)]">Pay Utility Bill</h3>
                    </div>
                  </div>

                  <form onSubmit={handlePayUtilityBill} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Member Name</label>
                      <select
                        name="memberId"
                        value={financeUtilityMemberId}
                        onChange={(e) => {
                          setFinanceUtilityMemberId(e.target.value);
                          setFinanceUtilityBillKey('');
                        }}
                        className="input text-sm"
                        required
                      >
                        <option value="" className="text-slate-900">Select Member</option>
                        {members.map(m => <option key={m.id} value={m.id} className="text-slate-900">{m.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Declared Utility Bill</label>
                      <select
                        name="billKey"
                        value={financeUtilityBillKey}
                        onChange={(e) => setFinanceUtilityBillKey(e.target.value)}
                        className="input text-sm"
                        required
                      >
                        <option value="" className="text-slate-900">Select Bill</option>
                        {(currentUtilityBillsByMember[financeUtilityMemberId] || []).map(bill => (
                          <option key={bill.key} value={bill.key} className="text-slate-900">
                            {bill.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="card p-5 rounded-[24px]">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Selected Bill Due</p>
                      <p className="text-2xl font-black text-rose-600 mt-2">
                        ৳{(
                          currentUtilityBillsByMember[financeUtilityMemberId]?.find(bill => bill.key === financeUtilityBillKey)?.due || 0
                        ).toFixed(0)}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Pay Amount</label>
                        <input name="amount" type="number" min="1" placeholder="৳ 0.00" className="input text-sm" required />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Date</label>
                        <input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="input text-sm" required />
                      </div>
                    </div>

                    <button className="w-full btn btn-primary">Pay Utility Bill</button>
                  </form>
                </div>
              </div>

              <PaymentHistoryPanel />
            </div>
          )}

          {activeTab === 'newMonth' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="panel p-10 rounded-[40px]">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
                  <div className="flex items-start gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-sm">
                      <RotateCcw size={24} />
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)] mb-2">Month Manager</p>
                      <h3 className="text-3xl font-black text-[var(--text)]">Manage Monthly Records</h3>
                      <p className="text-sm text-[var(--muted)] mt-3 max-w-2xl">
                        Review the current month or any previous archived month, then start a new month when you are ready.
                      </p>
                    </div>
                  </div>
                  <div className="min-w-[220px]">
                    <label className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)] mb-2 block">Select Month</label>
                    <select
                      value={selectedReportMonth}
                      onChange={(e) => setSelectedReportMonth(e.target.value)}
                      className="input text-sm bg-white/90 text-slate-900"
                    >
                      <option value="current" className="text-slate-900">Current ({currentMonthLabel})</option>
                      {monthHistory
                        .slice()
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .map(m => (
                          <option key={m.monthKey} value={m.monthKey} className="text-slate-900">{m.monthLabel}</option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
                  <div className="card p-6 rounded-[28px]">
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Selected Month</p>
                    <p className="text-2xl font-black text-[var(--text)] mt-3">{reportMonthLabel}</p>
                  </div>
                  <div className="card p-6 rounded-[28px]">
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Deposits</p>
                    <p className="text-2xl font-black text-[var(--text)] mt-3">৳{reportDepositsTotal.toFixed(0)}</p>
                  </div>
                  <div className="card p-6 rounded-[28px]">
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--muted)]">Expenses</p>
                    <p className="text-2xl font-black text-[var(--text)] mt-3">৳{reportTotalExpenses.toFixed(0)}</p>
                  </div>
                </div>

                <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-[32px] bg-[var(--surface-2)] border border-[var(--border)] p-6">
                  <div>
                    <p className="text-sm font-black text-[var(--text)]">Ready to close the current month?</p>
                    <p className="text-xs text-[var(--muted)] mt-1">This archives {currentMonthLabel} and carries balances forward automatically.</p>
                  </div>
                  <button
                    onClick={handleStartNewMonth}
                    className="btn btn-primary"
                  >
                    <RotateCcw size={16} /> Start a New Month
                  </button>
                </div>
              </div>
            </div>
          )}

          {false && activeTab === 'profile' && (
            <div className="max-w-7xl mx-auto space-y-12 pb-24 pt-12">

               {historyMemberId && (
                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                   <div className="bg-white w-full max-w-4xl rounded-[32px] shadow-2xl overflow-hidden">
                     <div className="flex items-center justify-between px-8 py-6 border-b border-[var(--border)]">
                       <div>
                         <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">Member History</p>
                         <h3 className="text-2xl font-black text-[var(--text)]">
                           {memberHistory[0]?.member?.name || 'Member'}
                         </h3>
                       </div>
                       <button onClick={() => setHistoryMemberId(null)} className="btn btn-secondary text-xs">Close</button>
                     </div>
                     <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                       {memberHistory.length === 0 && (
                         <p className="text-sm text-[var(--muted)] font-semibold">No history found for this member.</p>
                       )}
                       {memberHistory.map(({ month, totals, deposits, expenses, meals }) => (
                         <div key={month.monthKey} className="card rounded-[28px] p-6">
                           <div className="flex items-center justify-between mb-4">
                             <h4 className="font-black text-[var(--text)]">{month.monthLabel}</h4>
                             <div className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-[0.28em] ${totals.balance < 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                               {totals.balance < 0 ? 'Due' : 'Credit'}
                             </div>
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Deposits</p>
                               <p className="text-xl font-black">৳{totals.totalDeposit.toFixed(0)}</p>
                             </div>
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Meals</p>
                               <p className="text-xl font-black">{totals.totalMeals.toFixed(1)}</p>
                               <p className="text-[11px] text-[var(--muted)] font-semibold">Cost: ৳{totals.sharedMealCost.toFixed(0)}</p>
                             </div>
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)]">Balance</p>
                               <p className="text-xl font-black">৳{Math.abs(totals.balance).toFixed(0)}</p>
                             </div>
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)] mb-2">Deposits</p>
                               {deposits.length === 0 ? (
                                 <p className="text-xs text-[var(--muted)]">No deposits</p>
                               ) : (
                                 <div className="space-y-2">
                                   {deposits.map(d => (
                                     <div key={d.id} className="flex justify-between text-xs items-center">
                                       <span className="text-[var(--muted)]">
                                         {d.date}{d.note ? ` • ${d.note}` : ''}
                                         {d.note?.includes('Carry forward') && (
                                           <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-[0.2em] bg-slate-100 text-slate-500">Carry Forward</span>
                                         )}
                                       </span>
                                       <span className="font-bold">৳{d.amount}</span>
                                     </div>
                                   ))}
                                 </div>
                               )}
                             </div>
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)] mb-2">Expenses</p>
                               {expenses.length === 0 ? (
                                 <p className="text-xs text-[var(--muted)]">No expenses</p>
                               ) : (
                                 <div className="space-y-2">
                                   {expenses.map(e => (
                                     <div key={e.id} className="flex justify-between text-xs">
                                       <span className="text-[var(--muted)]">{e.date} • {e.category}</span>
                                       <span className="font-bold">৳{e.amount}</span>
                                     </div>
                                   ))}
                                 </div>
                               )}
                             </div>
                           </div>
                           <div className="mt-6">
                             <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--muted)] mb-2">Meals Breakdown</p>
                             {meals.length === 0 ? (
                               <p className="text-xs text-[var(--muted)]">No meals</p>
                             ) : (
                               <div className="space-y-2">
                                 {meals.map(me => (
                                   <div key={me.id} className="flex justify-between text-xs">
                                     <span className="text-[var(--muted)]">{me.date}</span>
                                     <span className="font-bold">B {me.breakfast} • L {me.lunch} • D {me.dinner}</span>
                                   </div>
                                 ))}
                               </div>
                             )}
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>
                 </div>
               )}
               <div className="bg-[var(--text)] p-12 rounded-[56px] text-white flex flex-col md:flex-row justify-between items-center relative overflow-hidden shadow-2xl">
                 <div className="relative z-10">
                    <h2 className="text-4xl font-black tracking-tighter mb-2 italic">House Ledger</h2>
                    <p className="text-slate-300 max-w-sm font-medium">Monthly breakdown for {reportMonthLabel}.</p>
                 </div>
                 <div className="relative z-10 flex flex-col md:flex-row items-center gap-4">
                    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl border border-white/15 px-4 py-3 rounded-2xl">
                       <span className="text-[9px] font-black uppercase tracking-[0.3em] text-blue-200">Month</span>
                       <select
                          value={selectedReportMonth}
                          onChange={(e) => setSelectedReportMonth(e.target.value)}
                          className="bg-transparent border-none text-sm font-black text-white outline-none"
                       >
                          <option value="current" className="text-slate-900">Current ({currentMonthLabel})</option>
                          {monthHistory
                            .slice()
                            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                            .map(m => (
                              <option key={m.monthKey} value={m.monthKey} className="text-slate-900">{m.monthLabel}</option>
                            ))}
                       </select>
                    </div>
                    <button
                      onClick={handleStartNewMonth}
                      className="btn btn-secondary text-xs"
                    >
                      Start New Month
                    </button>
                    <div className="bg-white/10 backdrop-blur-xl border border-white/15 p-6 rounded-[32px] text-center min-w-[140px]">
                       <p className="text-blue-200 text-[9px] font-black uppercase tracking-[0.3em] mb-1">Meal Rate</p>
                       <p className="text-4xl font-black tracking-tight italic">৳{reportMealRate}</p>
                    </div>
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {reportMemberStats.map(stat => (
                    <div key={stat.id} className="card rounded-[40px] p-8 flex flex-col group relative overflow-hidden">
                       <div className="flex justify-between items-start mb-8 relative z-10">
                          <div className="flex items-center gap-4">
                             <div className={`w-14 h-14 rounded-2xl ${stat.avatarColor} text-white flex items-center justify-center font-black text-xl shadow-lg shadow-black/5`}>{stat.name.charAt(0)}</div>
                             <div>
                                <h4 className="font-black text-[var(--text)]">{stat.name}</h4>
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--muted)] uppercase tracking-[0.24em]"><MapPin size={10}/> Room {stat.roomNumber}</div>
                             </div>
                          </div>
                          <div className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-[0.28em] ${stat.balance < 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                             {stat.balance < 0 ? 'Due' : 'Credit'}
                          </div>
                       </div>

                       <div className="space-y-4 flex-1 mb-8 relative z-10">
                          <div className="flex justify-between items-center text-[12px] pb-2 border-b border-[var(--border)]">
                             <span className="text-[var(--muted)] font-bold uppercase tracking-[0.24em]">Total Debits</span>
                             <span className="font-black text-rose-500">৳{stat.totalDebit.toFixed(0)}</span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 pl-2">
                             <div className="flex justify-between items-center text-[11px] text-[var(--muted)]">
                                <span>Meals ({stat.totalMeals})</span>
                                <span className="font-bold">৳{stat.sharedMealCost.toFixed(0)}</span>
                             </div>
                             <div className="flex justify-between items-center text-[11px] text-[var(--muted)]">
                                <span>Shared Utility</span>
                                <span className="font-bold">৳{stat.sharedUtilityCost.toFixed(0)}</span>
                             </div>
                          </div>
                          <div className="flex justify-between items-center text-[12px] pt-4 border-t border-[var(--border)]">
                             <span className="text-[var(--muted)] font-bold uppercase tracking-[0.24em]">Total Credits</span>
                             <span className="font-black text-emerald-600">৳{stat.totalCredit.toFixed(0)}</span>
                          </div>
                       </div>

                       <button
                          onClick={() => {
                            setProfileMemberId(stat.id);
                            setActiveTab('profile');
                          }}
                          className="btn btn-secondary text-xs w-full mb-3"
                       >
                          Open Profile
                       </button>
                       <button
                          onClick={() => setHistoryMemberId(stat.id)}
                          className="btn btn-secondary text-xs w-full"
                       >
                          View Full History
                       </button>
                    </div>
                  ))}
               </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
