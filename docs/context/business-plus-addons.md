# Business+ Add-ons Context

Use this for Account Add-ons, module access, enablement, dependency, CTA, and
scope questions.

## Naming

- User-facing discovery surface: **More Features** (renamed from "Account
  Add-ons"; the underlying catalog/model is still called Account Add-ons
  internally).
- Route: `/dashboard/account-add-ons` (unchanged — only the displayed label
  changed).
- Placement: Account Management sidebar group.
- "Business Modules" is historical/internal language. Prefer "Account Add-ons"
  for the underlying catalog/model in docs; "More Features" for the
  user-facing page name.
- Same Day Delivery and Integrations (Shopify, API Integration) are also
  surfaced on the More Features page, but are NOT part of the Account Add-ons
  catalog/activation model — see "Same Day Delivery and Integrations" below.
  The old top-level Integrations sidebar group is removed; Shopify and API
  Integration keep their existing dedicated pages, just reached from More
  Features now.

## Access Model

Module usability depends on:

- Contract inclusion.
- Account type: standard, Main Account, Subaccount.
- Scope: account-wide or per-subaccount.
- Role and permissions.
- Service coverage.
- Approval/request status.
- Setup/configuration status.
- Dependencies.

The service layer resolves access status and CTA. UI renders the result; it does
not re-derive eligibility or CTA copy.

## Status And CTA

- `included` -> Set up.
- `enabled` -> Open.
- `available_to_activate` -> Enable.
- `requires_setup` -> Continue setup.
- `requires_approval` -> Submit request.
- `requires_contract_revision` -> Request activation.
- `requires_dependency` -> dependency-specific CTA such as Enable Inventory first.
- `not_available` -> disabled/contact-support style handling.
- `coming_soon` -> disabled Coming soon.

## Curated Catalog

- Account & Scale: Subaccounts, Consolidated Billing.
- Delivery Services: On-Demand Delivery.
- Commerce: Inventory, Storefront.
- Advanced: Advanced Data Analytics, Custom Reports.

Not in the Account Add-ons catalog/activation model: default/core booking
tools, Same-Day Delivery, Shopify, API Integration, Webhooks, Product-linked
Booking, and overlapping branch/brand management concepts. Same Day Delivery
and Integrations still appear on the More Features page (see below) — they're
just not gated by this access model.

## Same Day Delivery and Integrations (More Features page, not the Add-ons model)

- **Same Day Delivery** (shown in the Delivery Services section): Basic's
  status comes from `lib/basicSameDayEnrollment.ts`'s real enrollment status
  (`approved` → "Enabled", no CTA; `not_enrolled`/`rejected` → "Join" CTA to
  the existing `/dashboard/same-day-delivery` enrollment flow; `pending` →
  disabled). Business+ has no enrollment flow yet, so it shows "Coming soon" —
  flagged as an open product question, not a resolved rule.
- **Integrations section** (API Integration, Shopify): status comes from each
  feature's own existing service — `shopifyService.getConnectedStore` for
  Shopify's connected/not-connected state; API Integration has no connect
  state and always reads "Available". CTAs navigate straight to the existing
  dedicated pages (`/dashboard/api-access`, `/dashboard/shopify` for
  Business+; the "coming soon" Basic equivalents for Basic) — never the
  Account Add-ons activation dialog.
- Neither is filtered by the page's All/Active/Available/Locked dropdown.

## Scope Rules

- Admin on Main Account can manage account-wide modules and subaccount-scoped
  modules where permissions allow.
- Admin drilled into a Subaccount acts within that scope.
- Managers stay scoped to their assigned Subaccount.
- Subaccount-level add-ons such as Inventory, Storefront, and On-Demand should
  not write enablement to Main scope.
- Storefront requires Inventory first.

## Current Risks

- Final backend activation/request endpoints are provisional.
- Advanced Analytics and Custom Reports remain gated concepts; persistence and
  scheduling are backend-owned.
