import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { DashboardShell } from './layouts/DashboardShell';
import { BasicLayout } from './layouts/BasicLayout';
import { BasicSegmentProvider } from './contexts/BasicSegmentContext';
import { BasicDashboard } from './pages/basic/BasicDashboard';
import { SaveAndEarnMore } from './pages/basic/SaveAndEarnMore';
import { HVMNudge } from './pages/basic/HVMNudge';
import { BasicDeliver } from './pages/basic/BasicDeliver';
import { BasicReceiver } from './pages/basic/BasicReceiver';
import { BasicBookingScreen } from './pages/basic/BasicBookingScreen';
import { BasicBookingSuccess } from './pages/basic/BasicBookingSuccess';
import { BasicAddressBook } from './pages/basic/BasicAddressBook';
import { BasicAccount } from './pages/basic/BasicAccount';
import { BasicOrders } from './pages/basic/BasicOrders';
import { BasicOrderDetail } from './pages/basic/BasicOrderDetail';
import { BasicBulkUpload } from './pages/basic/BasicBulkUpload';
import { BasicStore } from './pages/basic/BasicStore';
import { BasicInventory } from './pages/basic/BasicInventory';
import { BasicEarnings } from './pages/basic/BasicEarnings';
import { BasicSupport } from './pages/basic/BasicSupport';
import { BasicSettings } from './pages/basic/BasicSettings';
import { BasicSameDay } from './pages/basic/BasicSameDay';
import { BasicBusinessPreview } from './pages/basic/BasicBusinessPreview';
import { BasicV2Layout } from './layouts/BasicV2Layout';
import { BasicV2Dashboard } from './pages/basic-v2/BasicV2Dashboard';
import { BasicV2Deliver } from './pages/basic-v2/BasicV2Deliver';
import { BasicV2Receiver } from './pages/basic-v2/BasicV2Receiver';
import { BasicV2BookingScreen } from './pages/basic-v2/BasicV2BookingScreen';
import { BasicV2BookingSuccess } from './pages/basic-v2/BasicV2BookingSuccess';
import { Login } from './pages/Login';
import { DashboardWrapper } from './pages/DashboardWrapper';
import { Transactions } from './pages/Transactions';
import { TransactionDetails } from './pages/TransactionDetails';
import { TransactionBatchDetails } from './pages/TransactionBatchDetails';
import { BulkUploader } from './pages/BulkUploader';
import { BulkSpreadsheet } from './pages/BulkSpreadsheet';
import { BulkUploadSummary } from './pages/BulkUploadSummary';
// Code-split the recharts-heavy analytics page into its own chunk (keeps the
// main bundle smaller; resolves the long-standing bundle-size warning).
const DataAnalytics = lazy(() => import('./pages/DataAnalytics').then((m) => ({ default: m.DataAnalytics })));
// Routed Design System reference. Code-split into a single DS bundle via lazy().
// All DS pages live inside DSAppShell which handles its own nested routing.
const DSAppShell = lazy(() => import('../design-system/DSAppShell').then((m) => ({ default: m.DSAppShell })));
// Temporary internal changelog reference — direct-URL only, not linked from any nav.
const Changelog = lazy(() => import('./pages/Changelog').then((m) => ({ default: m.Changelog })));
import { Earnings } from './pages/Earnings';
import { EarningsSettlementDetail } from './pages/EarningsSettlementDetail';
import { BillingStatement } from './pages/BillingStatement';
import { PaymentSettings } from './pages/PaymentSettings';
import { AddressBookPage } from './pages/AddressBookPage';
import { APIAccess } from './pages/APIAccess';
import { Shopify } from './pages/Shopify';
import { SupportTickets } from './pages/SupportTickets';
import { SupportTicketDetail } from './pages/SupportTicketDetail';
import { SubAccounts } from './pages/SubAccounts';
import { AccountAccess } from './pages/AccountAccess';
import { AcceptInvitation } from './pages/AcceptInvitation';
import { Settings } from './pages/Settings';
import { AccountSettings } from './pages/AccountSettings';
import { EnableSubAccountsIntro } from './pages/EnableSubAccounts';
import { EnableSubAccountsSetup } from './pages/EnableSubAccountsSetup';
import { RequestSubAccount } from './pages/RequestSubAccount';
import { UsersPermissions } from './pages/UsersPermissions';
import { SubAccountSettings } from './pages/SubAccountSettings';
import { Notifications } from './pages/Notifications';
import { Reports } from './pages/Reports';
import { ServiceAdvisories } from './pages/ServiceAdvisories';
import { Claims } from './pages/Claims';
import { ClaimDetail } from './pages/ClaimDetail';
import { SlaAlerts } from './pages/SlaAlerts';
import { OperationsRequests } from './pages/OperationsRequests';
import { OpsRequestDetail } from './pages/OpsRequestDetail';
import { MoreFeatures } from './pages/MoreFeatures';
import { Inventory } from './pages/Inventory';
import { Storefront } from './pages/Storefront';
import { Promotions } from './pages/Promotions';
import { StorefrontOrderDetail } from './pages/StorefrontOrderDetail';
import { BasicAnalytics } from './pages/BasicAnalytics';
import { CustomReports } from './pages/CustomReports';
import { ProtectedRoute, AdminRoute, BusinessPlusOnlyRoute, BasicOnlyRoute } from './components/RouteGuards';
import { BasicEarningsPage } from './pages/basic-account/BasicEarningsPage';
import { PayoutSettingsPage } from './pages/basic-account/PayoutSettingsPage';
import { RewardsPage } from './pages/basic-account/RewardsPage';
import { VouchersPage } from './pages/basic-account/VouchersPage';
import { ReferralsPage } from './pages/basic-account/ReferralsPage';
import { SulitBundlesPage } from './pages/basic-account/SulitBundlesPage';
import { BookDelivery } from './pages/basic-account/BookDelivery';
import { BookDeliverySuccess } from './pages/basic-account/BookDeliverySuccess';
import { BasicServiceCatalogPage } from './pages/basic-account/BasicServiceCatalogPage';
import { SameDayDeliveryPage } from './pages/basic-account/SameDayDeliveryPage';
import { BasicShopifyPage } from './pages/basic-account/BasicShopifyPage';
import { BasicMerchantAnalyticsPage } from './pages/basic-account/BasicMerchantAnalyticsPage';
import { BasicApiIntegrationPage } from './pages/basic-account/BasicApiIntegrationPage';
import { TrackingPage } from './pages/TrackingPage';
import { StorefrontPreview } from './pages/StorefrontPreview';
import { StorefrontProductDetail } from './pages/StorefrontProductDetail';
import { BuyerCheckout } from './pages/BuyerCheckout';
import { CartReview } from './pages/CartReview';
import { CartCheckout } from './pages/CartCheckout';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Login,
  },
  {
    // Basic / self-serve mobile demo entry. Standalone from the Business+ dashboard.
    path: '/basic',
    element: (
      <BasicSegmentProvider>
        <BasicLayout />
      </BasicSegmentProvider>
    ),
    children: [
      { index: true, Component: BasicDashboard },
      { path: 'more',     Component: SaveAndEarnMore },
      { path: 'qualify',  Component: HVMNudge },
      { path: 'deliver',            Component: BasicDeliver },
      { path: 'deliver/receiver',   Component: BasicReceiver },
      { path: 'deliver/booking',    Component: BasicBookingScreen },
      { path: 'deliver/success',    Component: BasicBookingSuccess },
      { path: 'address-book',       Component: BasicAddressBook },
      { path: 'account',  Component: BasicAccount },
      // Basic-native deep pages — keep self-serve sellers inside BasicLayout
      // instead of dropping them into the Business+ /dashboard chrome.
      { path: 'orders',      Component: BasicOrders },
      { path: 'orders/:id',  Component: BasicOrderDetail },
      { path: 'bulk',        Component: BasicBulkUpload },
      { path: 'store',       Component: BasicStore },
      { path: 'inventory',   Component: BasicInventory },
      { path: 'earnings',    Component: BasicEarnings },
      { path: 'support',     Component: BasicSupport },
      { path: 'settings',         Component: BasicSettings },
      { path: 'same-day',         Component: BasicSameDay },
      { path: 'business-preview', Component: BasicBusinessPreview },
    ],
  },
  {
    // V2 UI experiment — clean Tailwind/shadcn-style Basic surfaces.
    // To revert: delete src/app/pages/basic-v2/, src/app/layouts/BasicV2Layout.tsx,
    // and remove this route group. /basic is unaffected.
    path: '/basic-v2',
    element: (
      <BasicSegmentProvider>
        <BasicV2Layout />
      </BasicSegmentProvider>
    ),
    children: [
      { index: true,                    Component: BasicV2Dashboard },
      { path: 'delivery',               Component: BasicV2Deliver },
      { path: 'delivery/receiver',      Component: BasicV2Receiver },
      { path: 'delivery/booking',       Component: BasicV2BookingScreen },
      { path: 'delivery/success',       Component: BasicV2BookingSuccess },
    ],
  },
  {
    // Routed GGX Design System reference. The /* wildcard lets DSAppShell handle
    // all sub-paths internally. Does not touch any production flow.
    path: '/design-system/*',
    element: (
      <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading design system…</div>}>
        <DSAppShell />
      </Suspense>
    ),
  },
  {
    // Temporary internal changelog reference page. Accessible directly via
    // /changelog only — intentionally not added to any navigation menu.
    path: '/changelog',
    element: (
      <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading changelog…</div>}>
        <Changelog />
      </Suspense>
    ),
  },
  {
    // Public Account Access invitation acceptance page — no ProtectedRoute
    // (the person accepting isn't signed in yet; the token itself is the
    // credential that scopes what they can do here).
    path: '/invite/:token',
    Component: AcceptInvitation,
  },
  {
    path: '/track',
    Component: TrackingPage,
  },
  {
    path: '/track/:trackingNumber',
    Component: TrackingPage,
  },
  {
    // Public customer-facing storefront (browse products → add to cart).
    path: '/shop/:slug',
    Component: StorefrontPreview,
  },
  {
    // Public product detail (gallery, variant selection, add to cart).
    path: '/shop/:slug/product/:productSlug',
    Component: StorefrontProductDetail,
  },
  {
    // Cart review for a storefront session (adjust quantities → checkout).
    path: '/shop/:slug/cart',
    Component: CartReview,
  },
  {
    // Multi-product COD checkout (session cart).
    path: '/checkout',
    Component: CartCheckout,
  },
  {
    // Legacy single-product checkout (backward compat with Inventory share links).
    path: '/buy/:productId',
    Component: BuyerCheckout,
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardShell />
      </ProtectedRoute>
    ),
    children: [
      // Shared (Admin + Manager + Basic) — DashboardWrapper branches internally.
      { index: true, Component: DashboardWrapper },
      { path: 'transactions', Component: Transactions },
      // Dedicated Batch Details route (static segment) — never ambiguous with
      // `transactions/:id` below, which only ever matches a single segment.
      { path: 'transactions/batches/:batchId', Component: TransactionBatchDetails },
      { path: 'transactions/:id', Component: TransactionDetails },
      { path: 'claims', element: <BusinessPlusOnlyRoute><Claims /></BusinessPlusOnlyRoute> },
      { path: 'claims/:id', element: <BusinessPlusOnlyRoute><ClaimDetail /></BusinessPlusOnlyRoute> },
      { path: 'sla-alerts', element: <BusinessPlusOnlyRoute><SlaAlerts /></BusinessPlusOnlyRoute> },
      { path: 'operations-requests', element: <BusinessPlusOnlyRoute><OperationsRequests /></BusinessPlusOnlyRoute> },
      { path: 'operations-requests/:id', element: <BusinessPlusOnlyRoute><OpsRequestDetail /></BusinessPlusOnlyRoute> },
      { path: 'bulk-uploader', Component: BulkUploader },
      // In-app spreadsheet entry — a focused step within Bulk Booking (no sidebar item).
      { path: 'bulk-uploader/spreadsheet', Component: BulkSpreadsheet },
      { path: 'bulk-uploader/summary/:id', Component: BulkUploadSummary },
      // Completed/booked batches have no separate Bulk Upload detail page —
      // Recent Uploads routes them straight to the canonical
      // `transactions/batches/:batchId` Batch Details page (Transactions-owned).
      { path: 'bulk-upload-summary', Component: BulkUploadSummary },
      {
        path: 'analytics',
        element: (
          <BusinessPlusOnlyRoute>
            <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading analytics…</div>}>
              <DataAnalytics />
            </Suspense>
          </BusinessPlusOnlyRoute>
        ),
      },
      { path: 'address-book', Component: AddressBookPage },
      { path: 'api-access', element: <BusinessPlusOnlyRoute><APIAccess /></BusinessPlusOnlyRoute> },
      { path: 'shopify', element: <BusinessPlusOnlyRoute><Shopify /></BusinessPlusOnlyRoute> },
      { path: 'support-tickets', Component: SupportTickets },
      { path: 'support-tickets/:id', Component: SupportTicketDetail },
      { path: 'complaints', element: <Navigate to="/dashboard/support-tickets" replace /> },
      { path: 'notifications', Component: Notifications },
      // Account Access (navigation spec §1-§7) — Owner-only, independent of
      // Subaccounts, available to both Basic and Business+.
      { path: 'account-access', element: <AdminRoute><AccountAccess /></AdminRoute> },
      { path: 'advisories', element: <BusinessPlusOnlyRoute><ServiceAdvisories /></BusinessPlusOnlyRoute> },
      { path: 'settings', Component: Settings },
      { path: 'account-settings', Component: AccountSettings },

      // More Features (formerly "Account Add-ons") — discovery surface
      // (shared, incl. Basic). Gated feature routes render an
      // EnablementGate when not usable for the current scope. Route path
      // kept as-is (account-add-ons) to avoid breaking existing deep links;
      // only the user-facing label changed.
      { path: 'account-add-ons', Component: MoreFeatures },
      // Inventory/Storefront/Promotions are Business+-only FOR NOW (not a
      // permanent product boundary): the real Commerce backend's consolidated
      // Main Account view isn't segment-aware yet, so a Basic account's own
      // commerce data would be cross-tenant-visible to Business+ if it went
      // live (see businessModulesService.ts's BASIC_COMMERCE_PENDING_IDS,
      // which holds these to "Coming soon" in More Features for Basic).
      // Remove this wrapping once that backend isolation gap is closed.
      { path: 'inventory', element: <BusinessPlusOnlyRoute><Inventory /></BusinessPlusOnlyRoute> },
      { path: 'storefront', element: <BusinessPlusOnlyRoute><Storefront /></BusinessPlusOnlyRoute> },
      { path: 'promotions', element: <BusinessPlusOnlyRoute><Promotions /></BusinessPlusOnlyRoute> },
      // Store Orders list now lives as a tab under Transactions; the order detail
      // keeps its own route (linked from that tab).
      { path: 'storefront/orders/:id', element: <BusinessPlusOnlyRoute><StorefrontOrderDetail /></BusinessPlusOnlyRoute> },

      // Business+-only: subaccount settings (Managers can view their own subaccount's settings)
      { path: 'subaccounts/:id/settings', element: <BusinessPlusOnlyRoute><SubAccountSettings /></BusinessPlusOnlyRoute> },

      // Business+-only: reports (visible to Managers too, scoped to subaccount view)
      { path: 'reports', element: <BusinessPlusOnlyRoute><Reports /></BusinessPlusOnlyRoute> },
      { path: 'reports/custom', element: <BusinessPlusOnlyRoute><CustomReports /></BusinessPlusOnlyRoute> },
      // Basic Data Analytics — standalone demo page (unrelated to the Basic
      // *account* segment; it's the non-Advanced analytics tier). Business+ only.
      { path: 'analytics/basic', element: <BusinessPlusOnlyRoute><BasicAnalytics /></BusinessPlusOnlyRoute> },

      // Admin-only (parent-level finance, subaccounts, users) — Business+ only.
      { path: 'earnings',                        element: <AdminRoute><BusinessPlusOnlyRoute><Earnings /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'earnings/:settlementId',          element: <AdminRoute><BusinessPlusOnlyRoute><EarningsSettlementDetail /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'billing',           element: <AdminRoute><BusinessPlusOnlyRoute><BillingStatement /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'payment-settings',  element: <AdminRoute allowJourneyOverride="cod-main-account-payout"><BusinessPlusOnlyRoute><PaymentSettings /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'subaccounts',       element: <AdminRoute><BusinessPlusOnlyRoute><SubAccounts /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'subaccounts/enable',       element: <AdminRoute><BusinessPlusOnlyRoute><EnableSubAccountsIntro /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'subaccounts/enable/setup', element: <AdminRoute><BusinessPlusOnlyRoute><EnableSubAccountsSetup /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'subaccounts/request',      element: <AdminRoute><BusinessPlusOnlyRoute><RequestSubAccount /></BusinessPlusOnlyRoute></AdminRoute> },
      { path: 'users-permissions', element: <AdminRoute><BusinessPlusOnlyRoute><UsersPermissions /></BusinessPlusOnlyRoute></AdminRoute> },

      // Basic-only (new GGX Basic Account experience — spec §4/§6).
      { path: 'book-delivery',         element: <BasicOnlyRoute><BookDelivery /></BasicOnlyRoute> },
      { path: 'book-delivery/success', element: <BasicOnlyRoute><BookDeliverySuccess /></BasicOnlyRoute> },
      // Owner-only (navigation spec §3: Managers cannot access Earnings/COD
      // payout history or Payout Settings). Basic had no role gating at all
      // before Account Access made it multi-user — see plan's architecture
      // note #1. Rewards/Vouchers/Referrals/Sulit Bundles are financial-
      // adjacent (store credit/payouts) and not in the Manager allow-list,
      // so they get the same Owner-only gate.
      { path: 'basic-earnings',   element: <AdminRoute><BasicOnlyRoute><BasicEarningsPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'payout-settings',  element: <AdminRoute><BasicOnlyRoute><PayoutSettingsPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'rewards',          element: <AdminRoute><BasicOnlyRoute><RewardsPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'vouchers',         element: <AdminRoute><BasicOnlyRoute><VouchersPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'referrals',        element: <AdminRoute><BasicOnlyRoute><ReferralsPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'sulit-bundles',    element: <AdminRoute><BasicOnlyRoute><SulitBundlesPage /></BasicOnlyRoute></AdminRoute> },
      { path: 'services',                element: <BasicOnlyRoute><BasicServiceCatalogPage /></BasicOnlyRoute> },
      { path: 'same-day-delivery',        element: <BasicOnlyRoute><SameDayDeliveryPage /></BasicOnlyRoute> },
      { path: 'basic-shopify',            element: <BasicOnlyRoute><BasicShopifyPage /></BasicOnlyRoute> },
      { path: 'basic-merchant-analytics', element: <BasicOnlyRoute><BasicMerchantAnalyticsPage /></BasicOnlyRoute> },
      { path: 'basic-api-integration',    element: <BasicOnlyRoute><BasicApiIntegrationPage /></BasicOnlyRoute> },
    ],
  },
]);
