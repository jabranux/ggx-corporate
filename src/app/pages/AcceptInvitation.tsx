import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { IconAlertTriangle, IconMailOpened } from '@tabler/icons-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../contexts/AuthContext';
import { loginMockUser } from '../services/authService';
import {
  findInvitationByToken, acceptInvitationNewUser, acceptInvitationExistingUser,
  type InvitationLookup,
} from '../services/accountAccessService';

type LoadState = 'loading' | 'invalid' | 'expired' | 'ready';

/**
 * Account Access invitation acceptance page (navigation spec §5). Public
 * route (`/invite/:token`, no ProtectedRoute) — the invited person isn't
 * signed in yet. Two branches: a brand-new user sets a name + password; an
 * existing user signs in with their own credentials. Both end by attaching
 * the invitation's account assignment and landing on the dashboard.
 */
export function AcceptInvitation() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [invitation, setInvitation] = useState<InvitationLookup | null>(null);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // New-user form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Existing-user form
  const [existingPassword, setExistingPassword] = useState('');

  useEffect(() => {
    if (!token) { setLoadState('invalid'); return; }
    let cancelled = false;
    findInvitationByToken(token).then((lookup) => {
      if (cancelled) return;
      if (!lookup) { setLoadState('invalid'); return; }
      setInvitation(lookup);
      setLoadState(lookup.expired ? 'expired' : 'ready');
    });
    return () => { cancelled = true; };
  }, [token]);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleNewUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!firstName.trim() || !lastName.trim()) { setError('Enter your first and last name.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setSubmitting(true);
    setError(null);
    const result = await acceptInvitationNewUser(token, { firstName, lastName, password });
    setSubmitting(false);

    if (!result.success || !result.data) {
      // Someone already has a login for this email — fall back to the
      // existing-user sign-in branch instead of failing outright.
      if (result.error?.toLowerCase().includes('already exists')) {
        setMode('existing');
        setError('An account with this email already exists. Sign in below to accept the invitation.');
        return;
      }
      setError(result.error ?? 'Could not accept this invitation.');
      return;
    }

    const u = result.data.user;
    login({ name: u.name, email: u.email, role: u.role, accountId: u.accountId, accountName: u.accountName, accountSegment: u.accountSegment });
    navigate('/dashboard');
  };

  const handleExistingUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !invitation) return;
    setSubmitting(true);
    setError(null);
    const loginResult = await loginMockUser(invitation.email, existingPassword);
    if (!loginResult.success || !loginResult.user) {
      setSubmitting(false);
      setError(loginResult.error ?? 'Invalid email or password.');
      return;
    }
    const attachResult = await acceptInvitationExistingUser(token);
    setSubmitting(false);
    if (!attachResult.success) {
      setError(attachResult.error ?? 'Could not accept this invitation.');
      return;
    }
    const u = loginResult.user;
    login({ name: u.name, email: u.email, role: u.role, accountId: u.accountId, accountName: u.accountName, accountSegment: u.accountSegment });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          <div className="flex items-center gap-2 mb-6">
            <img src="https://gogoxpress.com/wp-content/uploads/2022/07/gogox-logo.png" alt="GoGo Xpress" className="h-7 w-auto" />
          </div>

          {loadState === 'loading' && <p className="text-sm text-gray-500">Checking your invitation…</p>}

          {loadState === 'invalid' && (
            <Alert variant="destructive" icon={<IconAlertTriangle className="w-4 h-4" />}>
              This invitation link is invalid. Ask the account owner to send a new one.
            </Alert>
          )}

          {loadState === 'expired' && (
            <Alert variant="destructive" icon={<IconAlertTriangle className="w-4 h-4" />}>
              This invitation has expired. Ask the account owner to resend it from Account Access.
            </Alert>
          )}

          {loadState === 'ready' && invitation && (
            <>
              <div className="flex items-start gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <IconMailOpened className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">You've been invited</h1>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Accept to get Manager access as <span className="font-medium text-gray-700">{invitation.email}</span>.
                  </p>
                </div>
              </div>

              {mode === 'new' ? (
                <form onSubmit={handleNewUserSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                    <Input value={invitation.email} disabled />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">First name</label>
                      <Input required autoFocus value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Last name</label>
                      <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                    <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm password</label>
                    <Input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 text-sm text-red-600">
                      <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {error}
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? 'Accepting…' : 'Accept invitation'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setMode('existing'); setError(null); }}
                    className="w-full text-center text-sm text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    I already have a GGX account
                  </button>
                </form>
              ) : (
                <form onSubmit={handleExistingUserSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                    <Input value={invitation.email} disabled />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                    <Input type="password" required autoFocus value={existingPassword} onChange={(e) => setExistingPassword(e.target.value)} />
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 text-sm text-red-600">
                      <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {error}
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? 'Signing in…' : 'Sign in and accept'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setMode('new'); setError(null); }}
                    className="w-full text-center text-sm text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    I'm new here — create a password instead
                  </button>
                </form>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
