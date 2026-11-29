import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { IconBuilding, IconArrowRight, IconSettings, IconSparkles, IconRefresh } from '@tabler/icons-react';
import { ConfirmDialog } from '../components/ui/Dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useSubAccounts } from '../contexts/SubAccountContext';
import { useAuth } from '../contexts/AuthContext';
import { isOwner as checkIsOwner } from '../hooks/useOwner';
import { BasicKycModal } from '../components/basic-account/BasicKycModal';
import { getKycProfile, hasCompletedKyc, resetKycProfile, type BasicKycProfile } from '../lib/basicKycProfile';

export function Settings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isBasic = user?.accountSegment === 'basic';
  // Enabling Subaccounts is a feature-activation action — Owner-only
  // (navigation spec §3), same as Account Add-ons activation.
  const isOwner = checkIsOwner(user);
  const accountId = user?.accountId ?? 'basic-guest';
  const [kycProfile, setKycProfile] = useState<BasicKycProfile>(() => getKycProfile(accountId));
  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [showKycResetConfirm, setShowKycResetConfirm] = useState(false);
  const { subAccountsEnabled, isMainAccountView, getCurrentAccountName, getCurrentAccountId } = useSubAccounts();

  // When the user is viewing a specific subaccount (not Main Account), surface a
  // contextual banner pointing to that subaccount's dedicated settings page.
  const inSubaccountView = subAccountsEnabled && !isMainAccountView();
  const subaccountId   = inSubaccountView ? getCurrentAccountId()   : null;
  const subaccountName = inSubaccountView ? getCurrentAccountName() : null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">
          {inSubaccountView
            ? `Main account settings — you are viewing as ${subaccountName}`
            : 'Manage business and operational configuration'}
        </p>
      </div>

      <div className="grid gap-6">
        {/* Subaccount context banner — shown when drilling into a subaccount */}
        {inSubaccountView && subaccountId && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <IconSettings className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-blue-900 mb-0.5">
                    Subaccount-specific settings
                  </p>
                  <p className="text-sm text-blue-800 mb-3">
                    You are currently viewing <strong>{subaccountName}</strong>. This page shows
                    main-account settings. For pickup address, manager assignments, and
                    subaccount-level configuration, visit the subaccount settings page.
                  </p>
                  <Link to={`/dashboard/subaccounts/${subaccountId}/settings`}>
                    <Button size="sm" variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-100">
                      Open Subaccount Settings
                      <IconArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Basic-only: update KYC/profiling answers used for home service
            recommendations (spec §2: "Allow users to update their answers
            later through Account"). Never gates access — see
            `lib/basicServiceCatalog.ts`. */}
        {isBasic && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <IconSparkles className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <CardTitle>Personalize your GGX experience</CardTitle>
                  <CardDescription className="text-blue-800">
                    {hasCompletedKyc(kycProfile)
                      ? 'Update your answers any time to refresh your home service recommendations.'
                      : 'Answer 4 quick questions so we can show you the most useful services first.'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Button onClick={() => setKycModalOpen(true)}>
                  {hasCompletedKyc(kycProfile) ? 'Update my answers' : 'Personalize now'}
                </Button>
                {/* Demo-only: wipes the saved profile entirely (not an edit)
                    so the first-time invite + flow can be re-demoed without
                    clearing browser storage by hand. Only meaningful once
                    there's something saved to wipe. */}
                {hasCompletedKyc(kycProfile) && (
                  <Button variant="ghost" size="sm" onClick={() => setShowKycResetConfirm(true)}>
                    <IconRefresh className="w-3.5 h-3.5 mr-1.5" /> Reset personalization (demo)
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <ConfirmDialog
          open={showKycResetConfirm}
          onClose={() => setShowKycResetConfirm(false)}
          onConfirm={() => {
            setKycProfile(resetKycProfile(accountId));
            setShowKycResetConfirm(false);
          }}
          title="Reset personalization?"
          description="This clears your saved profiling answers entirely — the Personalize invite will reappear on Home as if you never answered. For demoing the first-time flow repeatedly; your bookings and other account data are unaffected."
          confirmLabel="Reset"
          variant="destructive"
        />

        {/* Subaccounts is a Business+-only hierarchy concept — never offered to a
            Basic account. Enabling it is feature activation, so it's Owner-only. */}
        {!subAccountsEnabled && !isBasic && isOwner && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <IconBuilding className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <CardTitle>Enable Subaccounts</CardTitle>
                  <CardDescription className="text-blue-800">
                    Manage multiple brands, branches, or clients under one main account
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-blue-900 mb-4">
                Subaccounts allow you to organize your operations across different business units while keeping billing and finance consolidated. Perfect for businesses managing multiple brands, regional offices, or client accounts.
              </p>
              <Button onClick={() => navigate('/dashboard/subaccounts/enable')}>
                Enable Subaccounts
                <IconArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Personal profile/security/preferences live on the dedicated Account
            Settings page (navigation spec §4) — linked here for anyone who
            lands on this business/operational Settings page looking for them. */}
        <Card>
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-gray-900">Looking for your profile, password, or notification preferences?</p>
              <p className="text-sm text-gray-500 mt-0.5">Those have moved to Account Settings.</p>
            </div>
            <Button variant="outline" onClick={() => navigate('/dashboard/account-settings')} className="flex-shrink-0">
              Open Account Settings
              <IconArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {isBasic && (
        <BasicKycModal
          open={kycModalOpen}
          onClose={() => setKycModalOpen(false)}
          accountId={accountId}
          initialAnswers={kycProfile.answers}
          onSaved={setKycProfile}
        />
      )}
    </div>
  );
}
