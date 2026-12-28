/**
 * Every React Query key in the app. A hand-typed key with a typo doesn't fail: it silently stops
 * matching what it should invalidate.
 */
export const queryKeys = {
  profile: () => ['profile'] as const,
}
