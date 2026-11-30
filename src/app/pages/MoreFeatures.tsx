import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import {
  IconCircleCheck, IconClockHour4, IconLoader2, IconBolt, IconCode, IconBuildingStore,
} from '@tabler/icons-react';
import { Dialog } from '../components/ui/Dialog';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { ModuleCard } from '../components/ModuleCard';
import { FeatureCard } from '../components/FeatureCard';
import { useModuleAccessContext } from '../hooks/useModuleAccess';
import {
  getModuleCatalog, resolveAddonAccountId,
  type ModuleCategory,
  type ResolvedModule,
} from '../services/businessModulesService';
import { enableAddon, requestAddon, isAddonEnabledForAccount } from '../services/addonsService';
import { isAssignableAddon } from '../data/businessModules';
import { useSubAccounts } from '../contexts/SubAccountContext';
import { useAuth } from '../contexts/AuthContext';
import { useScopedAccountId } from '../hooks/useAccountScope';
import { getSameDayEnrollment } from '../lib/basicSameDayEnrollment';
import {
  getConnectedStore, getStoreStatusLabel, STORE_STATUS_META, STANDARD_ACCOUNT_ID,
  type ConnectedStore,
} from '../services/shopifyService';

interface ActivationOutcome {
  kind: 'enabled' | 'requested';
  title: string;
  message: string;
  route?: string;
}

type Phase = 'confirm' | 'submitting' | 'done';

/**
 * More Features (formerly "Account Add-ons") — the discovery surface for
 * OPTIONAL account capabilities, plus Same Day Delivery and Integrations
 * (API Integration, Shopify), which are surfaced here but link straight to
 * their own existing pages/flows rather than the activation dialog below.
 *
 * Account Add-ons (Subaccounts/Consolidated Billing/On-Demand Delivery/
 * Inventory/Storefront/Advanced Analytics/Custom Reports): status + CTA are
 * resolved by businessModulesService. Self-enable add-ons call enableAddon
 * directly; contract/approval add-ons call requestAddon, which submits a
 * request and pushes a Notification — approval flows from the Notifications
 * page.
 *
 * Same Day Delivery / API Integration / Shopify are NOT part of that
 * activation model (see docs/context/business-plus-addons.md) — their
 * status is read from their own existing services (basicSameDayEnrollment,
 * shopifyService) and their CTAs navigate straight to the existing
 * dedicated pages, never opening the dialog below.
 */
export function MoreFeatures() {
  const ctx = useModuleAccessContext();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subAccounts, subAccountsEnabled, setCurrentAccount } = useSubAccounts();
  const scopeId = useScopedAccountId();
  const [groups, setGroups] = useState<{ category: ModuleCategory; label: string; modules: ResolvedModule[] }[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'available' | 'locked'>('all');

  const [actioned, setActioned] = useState<ResolvedModule | null>(null);
  const [phase, setPhase] = useState<Phase>('confirm');
  const [outcome, setOutcome] = useState<ActivationOutcome | null>(null);
  // Target subaccount for assignable (subaccount-scoped) add-ons activated from
  // the Main Account consolidated view — prevents writing enablement to MAIN_SCOPE.
  const [targetSubaccountId, setTargetSubaccountId] = useState<string>('');

  const reload = useCallback(() => {
    getModuleCatalog(ctx).then(setGroups);
  }, [ctx]);

  useEffect(() => {
    let active = true;
    getModuleCatalog(ctx).then((g) => { if (active) setGroups(g); });
    return () => { active = false; };
  }, [ctx]);

  const isBasic = ctx.accountSegment === 'basic';

  // Shopify connection status for the current scope — same lookup the
  // dedicated Shopify page itself uses (standard account -> synthetic
  // STANDARD_ACCOUNT_ID; subaccount scope -> that subaccount's id; Main
  // Account consolidated view -> no single store, reads as not connected).
  const shopifyLookupId = !subAccountsEnabled ? STANDARD_ACCOUNT_ID : scopeId;
  const [shopifyStore, setShopifyStore] = useState<ConnectedStore | null>(null);
  useEffect(() => {
    if (isBasic) { setShopifyStore(null); return; }
    let active = true;
    getConnectedStore(shopifyLookupId).then((s) => { if (active) setShopifyStore(s); });
    return () => { active = false; };
  }, [isBasic, shopifyLookupId]);

  const openAction = (m: ResolvedModule) => {
    setActioned(m);
    setPhase('confirm');
    setOutcome(null);
    setTargetSubaccountId('');
  };

  const closeDialog = () => {
    setActioned(null);
    setPhase('confirm');
    setOutcome(null);
    setTargetSubaccountId('');
  };

  const handleConfirm = async () => {
    if (!actioned) return;
    setPhase('submitting');
    const { def, cta } = actioned;
    // Assignable add-ons activated from the Main Account consolidated view must
    // be written to the selected subaccount, not MAIN_SCOPE.
    const isAssignable = isAssignableAddon(def.id) && ctx.accountType === 'main';
    const accountId = isAssignable ? targetSubaccountId : resolveAddonAccountId(actioned.def, ctx);
    await new Promise((r) => setTimeout(r, 600));
    let result: ActivationOutcome;
    if (cta.kind === 'enable') {
      enableAddon(def.id, accountId);
      // Switch scope to the target subaccount so RootLayout and the add-on page
      // read the same scope immediately upon navigation.
      if (isAssignable && accountId) setCurrentAccount(accountId);
      result = {
        kind: 'enabled',
        title: `${def.name} enabled`,
        message: `${def.name} is now enabled for this account and ready to use.`,
        route: def.route,
      };
    } else {
      requestAddon(def.id, accountId);
      result = {
        kind: 'requested',
        title: 'Request submitted',
        message: `Your request for ${def.name} has been submitted. Your GGX account team will review it — check Notifications for updates and to confirm activation.`,
      };
    }
    setOutcome(result);
    setPhase('done');
    reload();
  };

  // Whether the open dialog requires a subaccount target (assignable module, main view).
  const needsTargetSelection = !!actioned && isAssignableAddon(actioned.def.id) && ctx.accountType === 'main';
  // Subaccounts eligible for the targeted add-on. Storefront requires Inventory first.
  const eligibleSubaccounts = needsTargetSelection
    ? subAccounts.filter((sa) =>
        actioned!.def.id !== 'storefront' || isAddonEnabledForAccount('inventory', sa.id)
      )
    : [];

  const filteredGroups = useMemo(() => {
    if (filter === 'all') return groups;
    const match = (m: ResolvedModule) => {
      if (filter === 'active') return m.status === 'enabled' || m.status === 'requires_setup' || m.status === 'included';
      if (filter === 'available') return m.status === 'available_to_activate';
      return ['requires_approval', 'requires_contract_revision', 'requires_dependency', 'not_available', 'coming_soon'].includes(m.status);
    };
    return groups
      .map((g) => ({ ...g, modules: g.modules.filter(match) }))
      .filter((g) => g.modules.length > 0);
  }, [groups, filter]);

  // Same Day Delivery — Basic reads the real enrollment status (same source
  // the Basic home shortcut badge uses); Business+ has no enrollment flow of
  // its own yet, so it reads as coming soon rather than inventing one.
  const sameDayCard = useMemo(() => {
    if (!isBasic) {
      return (
        <FeatureCard
          key="same_day_delivery"
          icon={IconBolt}
          name="Same Day Delivery"
          description="Urgent, same-day delivery for time-sensitive orders — separate from On-Demand Delivery."
          statusLabel="Coming soon"
          statusVariant="outline"
          note="Same Day Delivery enrollment isn't available for Business+ accounts yet."
          ctaLabel="Coming soon"
          ctaDisabled
          dimmed
        />
      );
    }
    const accountId = user?.accountId ?? 'basic-guest';
    const { status } = getSameDayEnrollment(accountId);
    if (status === 'approved') {
      return (
        <FeatureCard
          key="same_day_delivery"
          icon={IconBolt}
          name="Same Day Delivery"
          description="Urgent, same-day delivery for time-sensitive orders."
          statusLabel="Enabled"
          statusVariant="success"
        />
      );
    }
    if (status === 'pending') {
      return (
        <FeatureCard
          key="same_day_delivery"
          icon={IconBolt}
          name="Same Day Delivery"
          description="Urgent, same-day delivery for time-sensitive orders."
          statusLabel="Pending"
          statusVariant="warning"
          note="Your Same Day Delivery application is pending review."
          ctaLabel="Request submitted"
          ctaDisabled
        />
      );
    }
    return (
      <FeatureCard
        key="same_day_delivery"
        icon={IconBolt}
        name="Same Day Delivery"
        description="Urgent, same-day delivery for time-sensitive orders."
        statusLabel="Available"
        statusVariant="info"
        ctaLabel="Join"
        onCtaClick={() => navigate('/dashboard/same-day-delivery')}
      />
    );
  }, [isBasic, user?.accountId, navigate]);

  const apiIntegrationCard = useMemo(() => {
    if (isBasic) {
      return (
        <FeatureCard
          key="api_integration"
          icon={IconCode}
          name="API Integration"
          description="Connect your own system to GoGo Xpress."
          statusLabel="Coming soon"
          statusVariant="outline"
          ctaLabel="Coming soon"
          ctaDisabled
          dimmed
        />
      );
    }
    return (
      <FeatureCard
        key="api_integration"
        icon={IconCode}
        name="API Integration"
        description="Connect your own system to GoGo Xpress."
        statusLabel="Available"
        statusVariant="info"
        ctaLabel="Open"
        ctaVariant="default"
        onCtaClick={() => navigate('/dashboard/api-access')}
      />
    );
  }, [isBasic, navigate]);

  const shopifyCard = useMemo(() => {
    if (isBasic) {
      return (
        <FeatureCard
          key="shopify"
          icon={IconBuildingStore}
          name="Shopify"
          description="Connect your Shopify store to GoGo Xpress."
          statusLabel="Coming soon"
          statusVariant="outline"
          ctaLabel="Coming soon"
          ctaDisabled
          dimmed
        />
      );
    }
    if (shopifyStore) {
      const label = getStoreStatusLabel(shopifyStore);
      const meta = STORE_STATUS_META[label];
      return (
        <FeatureCard
          key="shopify"
          icon={IconBuildingStore}
          name="Shopify"
          description="Connect your Shopify store to GoGo Xpress."
          statusLabel={label}
          statusVariant={meta.variant}
          ctaLabel="Open"
          ctaVariant="default"
          onCtaClick={() => navigate('/dashboard/shopify')}
        />
      );
    }
    return (
      <FeatureCard
        key="shopify"
        icon={IconBuildingStore}
        name="Shopify"
        description="Connect your Shopify store to GoGo Xpress."
        statusLabel="Not connected"
        statusVariant="outline"
        ctaLabel="Connect"
        onCtaClick={() => navigate('/dashboard/shopify')}
      />
    );
  }, [isBasic, shopifyStore, navigate]);

  // Section order: Account & Scale, Delivery Services, Commerce,
  // Integrations, Advanced. Account Add-ons sections (Account & Scale,
  // Commerce, Advanced) render only when they have a visible module under
  // the current filter, same as before. Same Day Delivery always renders
  // inside Delivery Services, and Integrations always renders as its own
  // section — neither is part of the Account Add-ons activation model, so
  // neither is filtered by the All/Active/Available/Locked dropdown above.
  const sections: ReactNode[] = [];
  const pushSection = (key: string, label: string, content: ReactNode) => {
    sections.push(
      <section key={key} className={sections.length > 0 ? 'pt-6 border-t border-gray-200' : undefined}>
        <h2 className="text-sm font-semibold text-gray-900 mb-3">{label}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {content}
        </div>
      </section>
    );
  };

  const accountScaleGroup = filteredGroups.find((g) => g.category === 'account_scale');
  if (accountScaleGroup) {
    pushSection('account_scale', accountScaleGroup.label, accountScaleGroup.modules.map((m) => (
      <ModuleCard key={m.def.id} module={m} onAction={openAction} />
    )));
  }

  const deliveryGroup = filteredGroups.find((g) => g.category === 'delivery_services');
  pushSection('delivery_services', 'Delivery Services', (
    <>
      {deliveryGroup?.modules.map((m) => <ModuleCard key={m.def.id} module={m} onAction={openAction} />)}
      {sameDayCard}
    </>
  ));

  const commerceGroup = filteredGroups.find((g) => g.category === 'commerce');
  if (commerceGroup) {
    pushSection('commerce', commerceGroup.label, commerceGroup.modules.map((m) => (
      <ModuleCard key={m.def.id} module={m} onAction={openAction} />
    )));
  }

  pushSection('integrations', 'Integrations', (
    <>
      {apiIntegrationCard}
      {shopifyCard}
    </>
  ));

  const advancedGroup = filteredGroups.find((g) => g.category === 'advanced');
  if (advancedGroup) {
    pushSection('advanced', advancedGroup.label, advancedGroup.modules.map((m) => (
      <ModuleCard key={m.def.id} module={m} onAction={openAction} />
    )));
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">More Features</h1>
          <p className="text-gray-600 mt-1 max-w-2xl">
            Explore additional tools, services, and integrations. Some features may require setup,
            approval, or contract updates.
          </p>
        </div>
        <div className="w-44">
          <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option value="all">All add-ons</option>
            <option value="active">Active &amp; included</option>
            <option value="available">Available to enable</option>
            <option value="locked">Locked &amp; upcoming</option>
          </Select>
        </div>
      </div>

      {sections}

      <Dialog
        open={!!actioned}
        onClose={phase === 'submitting' ? () => {} : closeDialog}
        title={actioned ? (phase === 'done' && outcome ? outcome.title : actionTitle(actioned)) : ''}
        size="sm"
      >
        {actioned && phase !== 'done' && (
          <>
            <p className="text-sm text-gray-600">{actionBody(actioned)}</p>
            {needsTargetSelection && (
              <div className="mt-4 space-y-1.5">
                <label className="block text-xs font-medium text-gray-700">Assign to subaccount</label>
                {eligibleSubaccounts.length === 0 ? (
                  <p className="text-sm rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800">
                    {actioned.def.id === 'storefront'
                      ? 'Enable Inventory for a subaccount first — Storefront requires Inventory.'
                      : 'No subaccounts available.'}
                  </p>
                ) : (
                  <Select value={targetSubaccountId} onChange={(e) => setTargetSubaccountId(e.target.value)}>
                    <option value="">Select a subaccount…</option>
                    {eligibleSubaccounts.map((sa) => (
                      <option key={sa.id} value={sa.id}>{sa.name}</option>
                    ))}
                  </Select>
                )}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={closeDialog} disabled={phase === 'submitting'}>Cancel</Button>
              <Button
                onClick={handleConfirm}
                disabled={
                  phase === 'submitting' ||
                  (needsTargetSelection && (!targetSubaccountId || eligibleSubaccounts.length === 0))
                }
              >
                {phase === 'submitting'
                  ? <><IconLoader2 className="w-4 h-4 animate-spin" /> Submitting…</>
                  : actioned.cta.label}
              </Button>
            </div>
          </>
        )}

        {actioned && phase === 'done' && outcome && (
          <>
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${outcome.kind === 'requested' ? 'bg-blue-100' : 'bg-green-100'}`}>
                {outcome.kind === 'requested'
                  ? <IconClockHour4 className="w-5 h-5 text-blue-600" />
                  : <IconCircleCheck className="w-5 h-5 text-green-600" />}
              </div>
              <p className="text-sm text-gray-600 flex-1">{outcome.message}</p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              {outcome.kind === 'enabled' && outcome.route ? (
                <>
                  <Button variant="outline" onClick={closeDialog}>Close</Button>
                  <Button onClick={() => { const r = outcome.route!; closeDialog(); navigate(r); }}>
                    Open {actioned.def.name}
                  </Button>
                </>
              ) : (
                <Button onClick={closeDialog}>Done</Button>
              )}
            </div>
          </>
        )}
      </Dialog>

    </div>
  );
}

function actionTitle(m: ResolvedModule): string {
  switch (m.cta.kind) {
    case 'enable': return `Enable ${m.def.name}`;
    case 'request_activation': return `Request activation — ${m.def.name}`;
    default: return m.def.name;
  }
}

function actionBody(m: ResolvedModule): string {
  switch (m.cta.kind) {
    case 'enable':
      return `${m.def.name} can be enabled for your account. Confirm to turn it on and start using it right away.`;
    case 'request_activation':
      return `${m.def.name} may require a contract update. Submitting will send a request to your GGX account team — you'll receive a Notification when it's reviewed.`;
    default:
      return m.def.description;
  }
}
