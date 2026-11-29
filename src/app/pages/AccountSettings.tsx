import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { IconEdit, IconCheck, IconLoader2 } from '@tabler/icons-react';
import { Dialog } from '../components/ui/Dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Switch } from '../components/ui/Switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { AddressDisplayCard } from '../components/AddressDisplayCard';
import type { Address } from '../components/AddressBook';
import { useAuth } from '../contexts/AuthContext';
import {
  getNotificationPreferences, saveNotificationPreferences, DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
} from '../services/notificationPreferencesService';

type AccountSettingsTab = 'profile' | 'security' | 'preferences';

const VALID_TABS: AccountSettingsTab[] = ['profile', 'security', 'preferences'];

// Default pickup address shown on the account. Address Book is the source of
// truth for creating/editing addresses, so this is display-only here.
const companyAddress: Address = {
  id: 'company-default',
  label: 'office',
  name: 'Acme Corporation',
  mobileNumber: '+63 917 123 4567',
  province: 'Metro Manila',
  city: 'Makati',
  barangay: 'Poblacion',
  otherDetails: '5th Floor, ABC Building, Ayala Avenue',
  postalCode: '1226',
  isPreferred: true,
};

/**
 * Personal account configuration — My Profile / Security / Preferences
 * (navigation spec §4: "Account Settings" is personal profile, security, and
 * preferences, distinct from the business/operational `Settings` page).
 * Reached from both the desktop account flyout (per-section links) and the
 * Basic mobile sidedrawer's "Account Settings" secondary view (`?tab=`).
 */
export function AccountSettings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: AccountSettingsTab = VALID_TABS.includes(tabParam as AccountSettingsTab)
    ? (tabParam as AccountSettingsTab)
    : 'profile';

  const { user } = useAuth();
  const userKey = user?.email ?? 'anonymous';

  const [savingAccount, setSavingAccount] = useState(false);
  const [savedAccount, setSavedAccount] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedPrefs, setSavedPrefs] = useState(false);
  // Notification preferences — personal to this user (navigation spec §9),
  // persisted via notificationPreferencesService (previously local-only
  // state with a faked save and no persistence at all).
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  useEffect(() => {
    let cancelled = false;
    getNotificationPreferences(userKey).then((prefs) => { if (!cancelled) setNotifPrefs(prefs); });
    return () => { cancelled = true; };
  }, [userKey]);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordSaved, setPasswordSaved] = useState(false);

  const handleSaveAccount = async () => {
    setSavingAccount(true);
    await new Promise((r) => setTimeout(r, 700));
    setSavingAccount(false);
    setSavedAccount(true);
    setTimeout(() => setSavedAccount(false), 3000);
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    await saveNotificationPreferences(userKey, notifPrefs);
    setSavingPrefs(false);
    setSavedPrefs(true);
    setTimeout(() => setSavedPrefs(false), 3000);
  };

  const handleChangePassword = async () => {
    setPasswordSaved(true);
    await new Promise((r) => setTimeout(r, 800));
    setPasswordForm({ current: '', next: '', confirm: '' });
    setTimeout(() => { setShowChangePassword(false); setPasswordSaved(false); }, 1200);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-gray-600 mt-1">Manage your personal profile, security, and preferences</p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setSearchParams({ tab: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="profile">My Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>My Profile</CardTitle>
              <CardDescription>Update your personal and company details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Company Name</label>
                <Input defaultValue="Acme Corporation" />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <Input type="email" defaultValue="admin@acme.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
                  <Input type="tel" defaultValue="+63 917 123 4567" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-700">Pickup Address</label>
                  <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => navigate('/dashboard/address-book')}>
                    <IconEdit className="w-3.5 h-3.5 mr-1.5" />
                    Edit in Address Book
                  </Button>
                </div>
                <Card className="border-blue-300 ring-1 ring-blue-200">
                  <CardContent className="p-5">
                    <AddressDisplayCard address={companyAddress} />
                  </CardContent>
                </Card>
                <p className="text-xs text-gray-500 mt-2">
                  Addresses are managed in the Address Book to keep pickup-supported locations consistent.
                </p>
              </div>
              <div className="flex gap-3 pt-4">
                <Button onClick={handleSaveAccount} disabled={savingAccount}>
                  {savingAccount ? (
                    <><IconLoader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</>
                  ) : savedAccount ? (
                    <><IconCheck className="w-4 h-4 mr-2" />Saved</>
                  ) : 'Save Changes'}
                </Button>
                <Button variant="outline" onClick={() => setSavedAccount(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage password and security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Button variant="outline" onClick={() => setShowChangePassword(true)}>Change Password</Button>
              </div>
              <div className="pt-4 border-t border-gray-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600" />
                  <span className="text-sm text-gray-700">Enable two-factor authentication</span>
                </label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>Manage email and notification preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(
                [
                  { id: 'delivery', label: 'Delivery status updates' },
                  { id: 'billing', label: 'Billing and invoice notifications' },
                  { id: 'weekly', label: 'Weekly summary reports' },
                  { id: 'marketing', label: 'Marketing and promotional emails' },
                ] as const
              ).map((item) => {
                const on = notifPrefs[item.id];
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-700">{item.label}</span>
                    <Switch
                      checked={on}
                      onCheckedChange={() => setNotifPrefs((p) => ({ ...p, [item.id]: !p[item.id] }))}
                      aria-label={item.label}
                    />
                  </div>
                );
              })}
              <div className="pt-4">
                <Button onClick={handleSavePrefs} disabled={savingPrefs}>
                  {savingPrefs ? (
                    <><IconLoader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</>
                  ) : savedPrefs ? (
                    <><IconCheck className="w-4 h-4 mr-2" />Saved</>
                  ) : 'Update Preferences'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={showChangePassword} onClose={() => setShowChangePassword(false)} size="sm" title="Change Password">
        {passwordSaved ? (
          <div className="flex items-center gap-2 text-emerald-700 py-4">
            <IconCheck className="w-5 h-5" />
            <span className="text-sm font-medium">Password updated successfully.</span>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
                <Input type="password" value={passwordForm.current} onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
                <Input type="password" value={passwordForm.next} onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
                <Input type="password" value={passwordForm.confirm} onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowChangePassword(false)}>Cancel</Button>
              <Button
                size="sm"
                disabled={!passwordForm.current || !passwordForm.next || passwordForm.next !== passwordForm.confirm}
                onClick={handleChangePassword}
              >
                Update Password
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
