import { useAuth, type AuthUser } from '../contexts/AuthContext';

/**
 * "Owner" (navigation spec: full account access and administrative control)
 * is the existing `role: 'admin'` key — kept as-is in code (no rename) per
 * product decision; only UI copy says "Owner". Centralizes the check so new
 * Account Access / permission-matrix gating doesn't hand-roll
 * `user?.role === 'admin'` in a dozen places.
 */
export function isOwner(user: AuthUser | null): boolean {
  return user?.role === 'admin';
}

export function useIsOwner(): boolean {
  const { user } = useAuth();
  return isOwner(user);
}
