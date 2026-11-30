# GGX Business+ — Account Add-ons Model

> Master reference for the modular Account Add-ons direction. Read this first for
> any module-access, enablement, or contract-gating work. Companion docs:
> `contract_module_rules.md`, `feature_enablement_rules.md`, `service_type_rules.md`,
> `commerce_rules.md`, `inventory_rules.md`, `storefront_rules.md`,
> `spreadsheet_booking_rules.md`.

## Naming direction

The product is evolving from **GGX Corporate** into **GGX Business+** — a broader
business logistics and commerce operations platform serving corporate accounts,
SMEs, sellers, brands, branches, subaccounts, inventory, storefront, delivery
services, and integrations.

**Migration stance:** current user-facing product copy is GGX Business+ where
documented. Stable route names, package names, and internal architecture labels
can remain `ggx-corporate` / GGX Corporate until a dedicated technical rename.

## Core principle

GGX Business+ does **not** ship every feature to every account at once. It is
**modular**. Optional capabilities are discoverable in **Account Add-ons** but
access is gated. A module can be visible without being usable yet — the CTA
changes with access status.

## Access dimensions (all must pass for a module to be usable)

1. **Account contract** — is the module included / available / excluded?
2. **Account type** — Standard Account, Main Account, Subaccount.
3. **Subaccount rules** — inherited from Main vs enabled per-subaccount.
4. **User role + permissions** — Admin vs Manager; granular permission keys.
5. **Service coverage** — geographic/service-area availability (e.g. On-Demand).
6. **Approval status** — some modules require an approved request.
7. **Setup status** — included modules may still need configuration.
8. **Dependencies** — e.g. Storefront requires Inventory first.

## Module access statuses

| Status | Meaning |
|---|---|
| `included` | In the account's contract. May still need setup. |
| `available_to_activate` | Self-serve; the user can enable it now. |
| `enabled` | Active and configured — ready to open. |
| `requires_setup` | Included/enabled but not yet configured. |
| `requires_approval` | Needs an approved request before use. |
| `requires_contract_revision` | Needs a contract change / sales activation. |
| `requires_dependency` | A prerequisite module must be enabled first. |
| `not_available` | Not offered for this account type / service area. |
| `coming_soon` | Planned; not yet released. |

## CTA rules (status → primary CTA)

| Status | Primary CTA |
|---|---|
| `included` (not configured) | **Set up** |
| `enabled` | **Open** |
| `available_to_activate` | **Enable** |
| `requires_setup` | **Continue setup** |
| `requires_approval` | **Submit request** |
| `requires_contract_revision` | **Request activation** |
| `requires_dependency` | dependency-specific, e.g. **Enable Inventory first** |
| `not_available` | **Contact support** or disabled CTA |
| `coming_soon` | disabled **Coming soon** |

The single source of truth for status → CTA is
`businessModulesService.resolveCta()`. UI must not re-derive CTA text.

## More Features page (user-facing label)

- **User-facing name:** **More Features** (renamed from "Account Add-ons";
  route unchanged — `/dashboard/account-add-ons`). Lives in the **Account
  Management** sidebar group.
- **Intro copy:** "Explore additional tools, services, and integrations. Some
  features may require setup, approval, or contract updates."
- **Curated, not a full catalog.** The Account Add-ons section of this page
  (Account & Scale / Delivery Services' On-Demand Delivery / Commerce /
  Advanced) shows ONLY capabilities that are optional, gated, requestable,
  contract-based, require setup/approval/dependencies, or aren't fully
  available yet — status/CTA for those still come from
  `businessModulesService`. **Do not** list default / always-available
  features there. Enabled add-ons still appear with `enabled` status + an
  Open/Manage CTA; their work area is a dedicated sidebar page (revealed once
  enabled) or lives inside the relevant existing workflow (e.g. On-Demand
  becomes a booking/delivery service type, not its own page).
- **Same Day Delivery** (in Delivery Services) and **Integrations** (API
  Integration, Shopify) are also surfaced on this page, but are NOT part of
  the Account Add-ons activation model — see below.
- Categories shown as catalog sections with a clear divider between them; cards
  laid out up to 4 per row. No per-card category label (the section heading
  already states it).
- **Section order:** Account & Scale → Delivery Services → Commerce →
  Integrations → Advanced.

### Module card fields

module name · short description · status · contract/access note · dependency
note · primary CTA. (No per-card category label — removed in favor of the
section heading. The "available for / roles" line was removed earlier — that
detail lives in this doc / the add-on's own area.)

## Account Add-ons catalog (curated)

- **Account & Scale** — **Subaccounts** (self-enable; routes to the enable flow);
  **Consolidated Billing** (requires Subaccounts first → passive, disabled
  "Requires Subaccounts" CTA until Subaccounts is enabled; once on → "Request
  activation"). This is the `dependencyPassive` pattern: the prerequisite is
  enabled elsewhere, so the dependency CTA is informational, not actionable.
- **Delivery Services** — **On-Demand Delivery** (separate from Same-Day;
  immediate, non-consolidated; approval/contract/coverage-gated → "Submit
  request"). See `service_type_rules.md`.
- **Commerce** — **Inventory** (self-enable); **Storefront** (requires Inventory
  first; publish/unpublish anytime). See `commerce_rules.md`.
- **Advanced** — **Advanced Data Analytics** (dedicated analytics workspace,
  distinct from dashboard Basic Analytics); **Custom Reports** (beyond fixed Basic
  Reports templates).

**Not in this catalog** (always-available, or surfaced on the page without
going through the activation model — see below): Same-Day Delivery,
High-Volume Pickup, Special Pickup Support, Shopify, API Integration, Webhooks
(comes with API Integration), External Store Integration (overlaps Shopify/API),
Product-linked Booking (comes with Inventory), Branch/Brand Management (overlaps
Subaccounts for now), and all default Core Workspace / Booking Tools features.

## Same Day Delivery and Integrations on the More Features page

These are surfaced on More Features for discoverability, but are each driven
by their own existing service, not `businessModulesService`, and their CTAs
navigate straight to their own existing page/flow rather than opening the
Account Add-ons activation dialog:

- **Same Day Delivery** (Delivery Services section) — Basic reads the real
  enrollment status from `basicSameDayEnrollment.ts` (enabled → no CTA;
  not enrolled/rejected → **Join** → `/dashboard/same-day-delivery`, the
  existing enrollment flow; pending → disabled "Request submitted"). Business+
  has no enrollment flow of its own yet, so it reads as **Coming soon** — open
  product question, not an invented rule.
- **Integrations section** (API Integration, Shopify) — replaces the old
  top-level **Integrations** sidebar group, which is removed. Both keep their
  existing dedicated pages/routes (`/dashboard/api-access`, `/dashboard/shopify`
  for Business+; `/dashboard/basic-api-integration`, `/dashboard/basic-shopify`
  for Basic) and functionality unchanged — only their entry point moved onto
  this page. Business+ Shopify status reflects the real connected-store lookup
  (`shopifyService.getConnectedStore`); API Integration has no connect/
  disconnect state, so it reads as **Available** → **Open**. Basic's dedicated
  pages for both are still "coming soon" stubs, so both cards read **Coming
  soon** for Basic.
- Neither participates in the page's All/Active/Available/Locked filter
  dropdown (that filter is scoped to the Account Add-ons activation model) —
  both always render.

## Navigation / progressive reveal

- Keep the sidebar focused on **active/included + configured** features.
- **More Features** (under Account Management) is the discovery surface.
- Optional add-ons appear in the sidebar only after they are enabled (e.g.
  **Commerce** group with Inventory/Storefront), while remaining listed in
  More Features as `enabled`.
- The old top-level **Integrations** sidebar group (API Integration, Shopify)
  is removed — both are reachable from More Features instead, and keep their
  existing dedicated pages. Current groups (Operations / Analytics & Reports /
  Finance / Account Management / System) are extended, not rebuilt.

## Account / subaccount rules (summary)

- **Admin (Main Account context):** view/manage all account-scoped modules where
  contract + permissions allow; can request/activate modules account-wide or
  per-subaccount depending on the module.
- **Admin (Subaccount context):** manage scoped subaccount modules where allowed.
- **Manager:** access only the assigned subaccount; cannot enable global modules
  unless explicitly permitted.
- **Subaccount:** uses modules enabled for it or inherited from Main.
- Inventory/Storefront/booking records are scoped to the current account/
  subaccount. See `inventory_rules.md` and `storefront_rules.md`.

## Edge cases to handle (tracked)

Module visible but not in contract · included but not configured · requires
approval · requires contract revision · requires dependency · Manager tries to
activate a global module · Inventory/Storefront route opened while disabled ·
Storefront opened before Inventory · Subaccount accessing Main inventory ·
Storefront unpublish with pending orders / active deliveries · spreadsheet row
qty > stock · product inactive/deleted after attach to draft · service type
unavailable for account/subaccount · On-Demand outside service area · incomplete
pasted spreadsheet data · mixed valid/invalid rows. (Full handling per the
companion rule docs.)

## Data model / mock services

Mock structures (replaceable by future BFF `fetch()` — no real APIs yet):
module catalog · module access status · contract inclusion · approval/request
status · feature enablement · service types · inventory products · storefront
profile · storefront publish status · storefront orders (placeholder) ·
spreadsheet booking rows · product-attached booking rows.
</invoke>
