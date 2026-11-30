# Current State

Read this after `docs/session_state.md` when resuming work or checking the latest
project truth.

## Product State

- GGX Corporate is the repo/project, while user-facing product copy is moving
  toward GGX Business+.
- The app is a business logistics dashboard for bulk operations, not an individual
  customer booking app.
- Main Account, Subaccount, and Manager scoping are core product rules.
- **More Features** (renamed from "Account Add-ons" 2026-12-01; route and
  underlying catalog/model name unchanged) is the current discovery/activation
  surface for optional capabilities, plus Same Day Delivery and Integrations
  (API Integration, Shopify) — see `docs/context/business-plus-addons.md`. The
  older "Business Modules" label is historical/internal.

## App State

- For the latest validated checkpoint, build status, and most recent feature work,
  read `docs/session_state.md` (the authoritative current-state file). Do not treat
  any commit hash or session number quoted in this file as the current head.
- Backend integration is the next major stage, but it is blocked until a real BFF
  exists.
- Mock/demo services remain the implementation substrate for current UI behavior.

## Standing Constraints

- Bulk booking stays primary.
- In-app Spreadsheet stays under Bulk Upload and has no sidebar item.
- Inventory product attachment in booking is grid-only and does not deduct or
  reserve stock.
- Storefront checkout/cart surfaces are demo/client-side until real order APIs
  exist.
- No frontend-owned authoritative rates, fees, financial totals, eligibility,
  SLA, analytics totals, stock deduction, or operational routing.

## Documentation Risks

- Some detailed historical notes are archived in `docs/archive/session_log_2026-06.md`.
- Exact frontend route/component details should be verified in source only when an
  implementation task needs them.
- BFF endpoint shapes remain provisional until backend contracts exist.
