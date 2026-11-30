import { useEffect, useState } from 'react';
import {
  IconUserPlus, IconMail, IconRefresh, IconX, IconUserMinus,
  IconAlertTriangle, IconCheck, IconUsers, IconLink, IconCopy, IconMailFast,
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Dialog, ConfirmDialog, Drawer } from '../components/ui/Dialog';
import { ManagerRoleInfoBody } from '../components/ManagerRoleInfo';
import { useAuth } from '../contexts/AuthContext';
import { useSubAccounts } from '../contexts/SubAccountContext';
import {
  getAccountAccessList, inviteManager, resendInvitation, cancelInvitation,
  revokeAccess, updateAssignedAccounts, getAssignableAccountOptions, effectiveStatus,
  type AccountSegment,
} from '../services/accountAccessService';
import type { AppUser, AccessStatus } from '../data/users';

function initials(name: string) {
  return name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

const STATUS_BADGE: Record<AccessStatus, { variant: 'success' | 'pending' | 'danger' | 'default'; label: string }> = {
  active: { variant: 'success', label: 'Active' },
  pending: { variant: 'pending', label: 'Pending' },
  expired: { variant: 'danger', label: 'Expired' },
  revoked: { variant: 'default', label: 'Revoked' },
};

export function AccountAccess() {
  const { user } = useAuth();
  const { subAccountsEnabled } = useSubAccounts();
  const segment: AccountSegment = user?.accountSegment === 'basic' ? 'basic' : 'business_plus';
  // Account Access is independent of Subaccounts — the assignment column/picker
  // only matters when Subaccounts is enabled on a Business+ account.
  const showAccounts = segment === 'business_plus' && subAccountsEnabled;

  const [rows, setRows] = useState<AppUser[]>([]);
  const accountOptions = getAssignableAccountOptions(segment);

  const reload = async () => setRows(await getAccountAccessList(segment));
  useEffect(() => { reload(); }, [segment]);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteAccounts, setInviteAccounts] = useState<string[]>([]);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  // No real email is sent in this demo — the invite link is surfaced here
  // (and via "Copy link" on a Pending/Expired row) so the flow is actually
  // testable end-to-end.
  const [sentInviteLink, setSentInviteLink] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [assignTarget, setAssignTarget] = useState<AppUser | null>(null);
  const [assignSelection, setAssignSelection] = useState<string[]>([]);
  const [assignError, setAssignError] = useState<string | null>(null);

  const [revokeTarget, setRevokeTarget] = useState<AppUser | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppUser | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const invitationLinkFor = (u: AppUser) => `${window.location.origin}/invite/${u.inviteToken}`;
  const copyInviteLink = async (u: AppUser) => {
    const link = invitationLinkFor(u);
    try { await navigator.clipboard.writeText(link); } catch { /* clipboard unavailable — link is still shown */ }
    setCopiedId(u.id);
    setTimeout(() => setCopiedId((id) => (id === u.id ? null : id)), 2000);
  };

  const openInvite = () => {
    setInviteEmail(''); setInviteAccounts([]); setInviteError(null); setSentInviteLink(null); setInviteOpen(true);
  };

  const toggleInviteAccount = (id: string) =>
    setInviteAccounts((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      setInviteError('Enter a valid email address.');
      return;
    }
    setInviting(true);
    const result = await inviteManager({ segment, email: inviteEmail, assignedAccountIds: inviteAccounts });
    setInviting(false);
    if (!result.success || !result.data) { setInviteError(result.error ?? 'Unable to send invitation.'); return; }
    await reload();
    setSentInviteLink(invitationLinkFor(result.data));
  };

  const openAssign = (u: AppUser) => {
    setAssignTarget(u); setAssignSelection(u.subaccounts ?? []); setAssignError(null);
  };

  const toggleAssignAccount = (id: string) =>
    setAssignSelection((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));

  const handleAssignSave = async () => {
    if (!assignTarget) return;
    if (assignSelection.length === 0) { setAssignError('Select at least one account.'); return; }
    const result = await updateAssignedAccounts(segment, assignTarget.id, assignSelection);
    if (!result.success) { setAssignError(result.error ?? 'Unable to save assignments.'); return; }
    await reload();
    setAssignTarget(null);
  };

  const handleResend = async (u: AppUser) => {
    setActionError(null);
    const result = await resendInvitation(segment, u.id);
    if (!result.success) { setActionError(result.error ?? 'Unable to resend invitation.'); return; }
    await reload();
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    const result = await cancelInvitation(segment, cancelTarget.id);
    if (!result.success) { setActionError(result.error ?? 'Unable to cancel invitation.'); setCancelTarget(null); return; }
    await reload();
    setCancelTarget(null);
  };

  const confirmRevoke = async () => {
    if (!revokeTarget) return;
    const result = await revokeAccess(segment, revokeTarget.id);
    if (!result.success) { setActionError(result.error ?? 'Unable to revoke access.'); setRevokeTarget(null); return; }
    await reload();
    setRevokeTarget(null);
  };

  const [roleInfoOpen, setRoleInfoOpen] = useState(false);

  const managerCount = rows.filter((u) => u.role === 'Manager' && effectiveStatus(u) === 'active').length;
  const pendingCount = rows.filter((u) => effectiveStatus(u) === 'pending').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Account Access</h1>
          <p className="text-sm text-gray-600 mt-1">
            Give other people access to book and manage deliveries on your behalf.
          </p>
        </div>
        <Button onClick={openInvite}>
          <IconUserPlus className="w-4 h-4 mr-2" />
          Invite manager
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <IconUsers className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{managerCount}</p>
                <p className="text-xs sm:text-sm text-gray-600 truncate">Active managers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                <IconMailFast className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{pendingCount}</p>
                <p className="text-xs sm:text-sm text-gray-600 truncate">Pending invitations</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {actionError && (
        <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
          <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          {actionError}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>People with access</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                {showAccounts && <TableHead>Assigned accounts</TableHead>}
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => {
                const isOwnerRow = u.role === 'Admin';
                const status = effectiveStatus(u);
                const badge = STATUS_BADGE[status];
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-white">{initials(u.name)}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 leading-snug">{u.name}</div>
                          {isOwnerRow && <span className="text-xs text-gray-400">You</span>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">{u.email}</TableCell>
                    <TableCell>
                      {isOwnerRow ? (
                        <Badge variant="info">Owner</Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRoleInfoOpen(true)}
                          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-full"
                        >
                          <Badge variant="default" className="cursor-pointer hover:bg-gray-200 transition-colors">
                            Manager
                          </Badge>
                        </button>
                      )}
                    </TableCell>
                    {showAccounts && (
                      <TableCell>
                        {isOwnerRow ? (
                          <span className="text-sm text-gray-600">All accounts</span>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            {(u.subaccounts ?? []).map((id) => (
                              <span key={id} className="text-sm text-gray-600 leading-snug">
                                · {accountOptions.find((o) => o.id === id)?.name ?? id}
                              </span>
                            ))}
                            {(u.subaccounts ?? []).length === 0 && (
                              <span className="text-xs text-gray-400 italic">No account assigned</span>
                            )}
                          </div>
                        )}
                      </TableCell>
                    )}
                    <TableCell><Badge variant={badge.variant}>{badge.label}</Badge></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {isOwnerRow && <span className="text-xs text-gray-400 px-2">—</span>}
                        {!isOwnerRow && status === 'active' && (
                          <>
                            {showAccounts && (
                              <Button variant="ghost" size="sm" onClick={() => openAssign(u)}>Manage accounts</Button>
                            )}
                            <Button
                              variant="ghost" size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setRevokeTarget(u)}
                            >
                              <IconUserMinus className="w-3.5 h-3.5 mr-1" />
                              Revoke
                            </Button>
                          </>
                        )}
                        {!isOwnerRow && (status === 'pending' || status === 'expired') && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => copyInviteLink(u)}>
                              {copiedId === u.id ? (
                                <><IconCheck className="w-3.5 h-3.5 mr-1 text-green-600" />Copied</>
                              ) : (
                                <><IconLink className="w-3.5 h-3.5 mr-1" />Copy link</>
                              )}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleResend(u)}>
                              <IconRefresh className="w-3.5 h-3.5 mr-1" />
                              Resend
                            </Button>
                            <Button
                              variant="ghost" size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setCancelTarget(u)}
                            >
                              <IconX className="w-3.5 h-3.5 mr-1" />
                              Cancel
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About the Manager role</CardTitle>
        </CardHeader>
        <CardContent>
          <ManagerRoleInfoBody segment={segment} subAccountsEnabled={subAccountsEnabled} />
        </CardContent>
      </Card>

      <Drawer open={roleInfoOpen} onClose={() => setRoleInfoOpen(false)} title="About the Manager role">
        <ManagerRoleInfoBody segment={segment} subAccountsEnabled={subAccountsEnabled} />
      </Drawer>

      {/* Invite manager modal */}
      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)} size="md">
        {sentInviteLink ? (
          <>
            <h3 className="text-base font-semibold text-gray-900">Invitation ready</h3>
            <p className="text-sm text-gray-500 mt-1 mb-4">
              No real email is sent in this demo — share this single-use link with {inviteEmail} directly.
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
              <IconLink className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-700 truncate flex-1">{sentInviteLink}</span>
              <Button
                size="sm" variant="outline"
                onClick={async () => { try { await navigator.clipboard.writeText(sentInviteLink); } catch { /* ignore */ } }}
              >
                <IconCopy className="w-3.5 h-3.5 mr-1" />
                Copy
              </Button>
            </div>
            <div className="flex justify-end pt-5">
              <Button size="sm" onClick={() => setInviteOpen(false)}>Done</Button>
            </div>
          </>
        ) : (
        <>
        <h3 className="text-base font-semibold text-gray-900">Invite manager</h3>
        <p className="text-sm text-gray-500 mt-1 mb-5">
          We'll send a secure, single-use invitation link to this email address.
        </p>
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
            <div className="relative">
              <IconMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="email" required autoFocus
                placeholder="manager@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {showAccounts && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assign to accounts <span className="text-gray-400 font-normal">(select one or more; defaults to Main Account)</span>
              </label>
              <div className="space-y-2 rounded-lg border border-gray-200 p-3 bg-gray-50">
                {accountOptions.map((opt) => {
                  const selected = inviteAccounts.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 border cursor-pointer transition-colors ${
                        selected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 pointer-events-none ${selected ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                        {selected && <IconCheck className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <input type="checkbox" className="sr-only" checked={selected} onChange={() => toggleInviteAccount(opt.id)} />
                      <span className="text-sm font-medium text-gray-800">{opt.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-600 leading-relaxed">
            This invites them as a <span className="font-medium text-gray-700">Manager</span> — they can book and
            manage deliveries, view shipments, and get transactional notifications for their assigned account(s).
            They cannot view earnings or payout information, change account settings, invite other managers, or
            manage Subaccounts.
          </div>

          {inviteError && (
            <div className="flex items-start gap-2 text-sm text-red-600">
              <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {inviteError}
            </div>
          )}

          <div className="flex gap-2.5 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={inviting}>{inviting ? 'Sending…' : 'Send invitation'}</Button>
          </div>
        </form>
        </>
        )}
      </Dialog>

      {/* Manage account assignments modal */}
      <Dialog open={!!assignTarget} onClose={() => setAssignTarget(null)} size="md">
        <h3 className="text-base font-semibold text-gray-900">Manage accounts — {assignTarget?.name}</h3>
        <p className="text-sm text-gray-500 mt-1 mb-5">Choose which accounts this Manager can access.</p>
        <div className="space-y-2 rounded-lg border border-gray-200 p-3 bg-gray-50">
          {accountOptions.map((opt) => {
            const selected = assignSelection.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 border cursor-pointer transition-colors ${
                  selected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 pointer-events-none ${selected ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'}`}>
                  {selected && <IconCheck className="w-2.5 h-2.5 text-white" />}
                </div>
                <input type="checkbox" className="sr-only" checked={selected} onChange={() => toggleAssignAccount(opt.id)} />
                <span className="text-sm font-medium text-gray-800">{opt.name}</span>
              </label>
            );
          })}
        </div>
        {assignError && (
          <div className="flex items-start gap-2 text-sm text-red-600 mt-3">
            <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {assignError}
          </div>
        )}
        <div className="flex gap-2.5 justify-end pt-4">
          <Button variant="outline" size="sm" onClick={() => setAssignTarget(null)}>Cancel</Button>
          <Button size="sm" onClick={handleAssignSave}>Save</Button>
        </div>
      </Dialog>

      <ConfirmDialog
        open={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={confirmRevoke}
        title="Revoke access?"
        description={
          <>
            <span className="font-medium text-gray-700">{revokeTarget?.name}</span> ({revokeTarget?.email}) will
            immediately lose access to book or manage deliveries on this account. Their past activity and
            transaction history will be kept.
          </>
        }
        confirmLabel="Revoke Access"
        variant="destructive"
        confirmIcon={<IconUserMinus className="w-3.5 h-3.5 mr-1.5" />}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        title="Cancel invitation?"
        description={
          <>
            The invitation sent to{' '}
            <span className="font-medium text-gray-700">{cancelTarget?.email}</span> will no longer be valid.
          </>
        }
        confirmLabel="Cancel Invitation"
        variant="destructive"
        confirmIcon={<IconX className="w-3.5 h-3.5 mr-1.5" />}
      />
    </div>
  );
}
