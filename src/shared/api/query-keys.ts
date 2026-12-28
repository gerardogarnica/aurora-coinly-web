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
}
