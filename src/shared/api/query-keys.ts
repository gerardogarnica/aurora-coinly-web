/**
 * Every React Query key in the app. A hand-typed key with a typo doesn't fail: it silently stops
 * matching what it should invalidate.
 */
export const queryKeys = {
  profile: () => ['profile'] as const,
  /** Every category with its subcategories, archived ones included. */
  categories: () => ['categories'] as const,

  /** Every wallet. Also the prefix of all their histories, which any balance change invalidates. */
  wallets: () => ['wallets'] as const,
  walletHistory: (id: string, month: string) => ['wallets', id, 'history', month] as const,
  methods: () => ['methods'] as const,

  /** Prefix of everything made of transactions. */
  transactions: () => ['transactions'] as const,
  pendingTransactions: () => ['transactions', 'pending'] as const,
  /** The last weeks, to know which categories are used the most. */
  recentTransactions: () => ['transactions', 'recent'] as const,
  /** Planned before this month and never confirmed. */
  overduePlans: () => ['transactions', 'overdue-plans'] as const,
  /** The figures of the home screen. They carry the names of the accounts, methods and categories, like the rest. */
  dashboard: (today: string) => ['transactions', 'dashboard', today] as const,
  monthTransactions: (month: string) => ['transactions', 'month', month] as const,
  voidedTransactions: (month: string) => ['transactions', 'month', month, 'voided'] as const,
  /** What was spent in a year, to set up an annual goal. */
  yearTransactions: (year: string) => ['transactions', 'year', year] as const,
  transaction: (id: string) => ['transactions', 'one', id] as const,

  /** Prefix of the plan and everything it is made of. Any purchase or transfer changes it. */
  plan: () => ['plan'] as const,
  planLists: () => ['plan', 'list'] as const,
  monthlyPlan: (month: string) => ['plan', 'list', 'month', month] as const,
  budgets: (month: string) => ['plan', 'list', 'budgets', month] as const,
  annualGoals: (year: string) => ['plan', 'list', 'goals', year] as const,
  contributions: (month: string) => ['plan', 'list', 'contributions', month] as const,
  expectedIncomes: (month: string) => ['plan', 'list', 'incomes', month] as const,
  /** Each budget and goal with its purchases. */
  planDetails: () => ['plan', 'one'] as const,
  budget: (id: string, month: string) => ['plan', 'one', 'budget', id, month] as const,
  annualGoal: (id: string, year: string) => ['plan', 'one', 'goal', id, year] as const,
}
