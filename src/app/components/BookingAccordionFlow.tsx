/**
 * Accordion booking variant for the GGX Basic single-booking flow —
 * temporary prototyping tool, NOT a production feature (see
 * `BookDelivery.tsx`'s module docblock and `BookingUxSwitcher.tsx`). Combines
 * the Wizard's three logical groups (Pickup & Delivery, Item Details,
 * Review & Payment) into collapsible sections on one page instead of
 * separate steps, with no progress bar, and adds optional multiple-recipient
 * support that the Wizard variant does not have.
 *
 * Each section is its OWN `Card` (not one big card holding all three) so the
 * flow reads as a lightweight, scannable alternative to the Wizard rather
 * than a wizard crammed into one container — see the 2026-11-24 refinement
 * note below for the rest of that pass's intent (compact copy, no duplicate
 * validation text, no nested card-in-card in Review).
 *
 * Kept entirely self-contained with its own local state (never
 * `useBookingDraft`/`BookingDraft`) so this experiment can be iterated on
 * freely without risking the production Wizard flow it's being compared
 * against — see the module docblock in `BookDelivery.tsx` for why the two
 * variants are kept separate. Confirming here never navigates to the shared
 * `BookDeliverySuccess` screen (which is bound to a single booking id) —
 * success renders inline so one or many shipments can be shown at once.
 *
 * Single recipient (the common case) reuses the exact same section
 * components as the Wizard (`BookingAddressSection`, `BookingItemDetailsSection`)
 * so behavior and validation match exactly. Adding a second recipient
 * switches Pickup & Delivery and Item Details into a list-based multi-
 * recipient layout: one pickup, N recipients, one shared set of item details
 * that every recipient inherits until individually customized ("enter once,
 * customize only what's different").
 *
 * Multi-recipient entry points are temporarily disabled (2026-11-24, product
 * request) — `MULTI_RECIPIENT_ENABLED` below hides every way to reach more
 * than one recipient, so the flow is single-recipient-only in both variants
 * for now. The implementation itself (this file's `recipients` array,
 * per-recipient item overrides, consolidated review, multi-shipment confirm)
 * is untouched — every branch here still keys off `recipients.length`, not
 * the flag, so flipping it back to `true` re-enables the full experience
 * with no further changes.
 *
 * 2026-11-24 density/copy pass (same day, follow-up product request): split
 * the single big card into one card per section with spacing between them;
 * removed the duplicate red validation line under each section's own
 * Continue button (the sticky bottom bar's reason is now the one place that
 * shows it); shortened collapsed-section summaries to short "A → B · date" /
 * "pouch · COD status" / "total" strings; and flattened Review & Payment
 * from three stacked nested cards into plain divided rows so it doesn't read
 * as cards-inside-a-card. None of this touches the Wizard, which still
 * renders its own copies of `BookingAddressSection` / `BookingItemDetailsSection`
 * directly (not through this file).
 */
const MULTI_RECIPIENT_ENABLED = false;
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { IconPlus, IconTrash, IconTruckDelivery, IconBuildingStore, IconChevronLeft, IconChevronDown, IconCheck, IconPencil } from '@tabler/icons-react';
import { Card, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { BookingUxSwitcher, type BookingUxVariant } from './BookingUxSwitcher';
import { bookingSectionToneCardClassName, type BookingSectionTone } from '../lib/bookingSectionTone';
import { cn } from '../lib/utils';
import { BookingAddressSection, isCompleteAddress } from './BookingAddressSection';
import { BookingDeliverySection } from './BookingDeliverySection';
import { BookingItemDetailsSection } from './BookingItemDetailsSection';
import { BookingFeeBreakdownContent } from './BookingFeeBreakdownContent';
import { BookingAddressPickerDrawer } from './BookingAddressPickerDrawer';
import { labelColors, getDisplayLabel } from './AddressDisplayCard';
import { getDefaultBookingAddresses } from '../services/basicBookingPreferencesService';
import { recordBookingConfirmation } from '../lib/basicBookingHistory';
import {
  isPickupDateSelectable, estimateDeliveryDateRange,
  STANDARD_PICKUP_CUTOFF_HOUR, SAME_DAY_PICKUP_CUTOFF_HOUR,
} from '../lib/basicPickupScheduling';
import { classifyRegion } from '../lib/checkoutEstimates';
import { computeBookingTotals } from '../lib/basicBookingTotals';
import { getPackagingLabel, type PackagingSelection } from '../lib/basicPouchSizes';
import { getBasicItemCategoryLabel, type BasicItemCategory } from '../lib/basicItemCategories';
import { isOwnPackagingDimsValid } from '../lib/bookingFees';
import { EMPTY_MERCHANDISE_COD, EMPTY_OWN_PACKAGING_DIMS, type BookingDraft, type FirstMile, type ItemProtectionTier, type FeePayer, type SenderPaymentMethod, type MerchandiseCod, type OwnPackagingDims } from '../lib/basicBookingDraft';
import type { Address } from './AddressBook';
import type { DeliveryServiceType } from '../services/transactionService';

interface ItemFields {
  /** Derived, never typed directly except for the "Others" category — see `deriveItemDescription` below. */
  itemDescription: string;
  /** Accordion-only "What are you sending?" selection — the Wizard has no equivalent field. */
  category: BasicItemCategory | null;
  pouchSize: PackagingSelection;
  /** Only meaningful while `pouchSize === 'own'`. */
  ownPackagingDims: OwnPackagingDims;
  declaredValue: string;
  itemProtectionTier: ItemProtectionTier;
  merchandiseCod: MerchandiseCod;
}

const EMPTY_ITEM_FIELDS: ItemFields = {
  itemDescription: '',
  category: null,
  pouchSize: 'small',
  ownPackagingDims: EMPTY_OWN_PACKAGING_DIMS,
  declaredValue: '',
  itemProtectionTier: 'free',
  merchandiseCod: EMPTY_MERCHANDISE_COD,
};

/**
 * The booking's `itemDescription` is the selected category's label, or the
 * typed text for "Others" — see `BookingItemDetailsSection.tsx`'s module
 * docblock. Switching TO "Others" starts from a blank field rather than
 * carrying over the previous category's label (which would otherwise sit in
 * the text field looking like something the user typed); switching AWAY
 * from "Others" always overwrites whatever was typed with the new
 * category's label.
 */
function categoryChangePatch(category: BasicItemCategory): Pick<ItemFields, 'category' | 'itemDescription'> {
  return { category, itemDescription: category === 'others' ? '' : getBasicItemCategoryLabel(category) };
}

interface RecipientEntry {
  id: string;
  address: Address | null;
  /** null = inherits `sharedItemDetails`; set only once this recipient is individually customized. */
  itemOverride: ItemFields | null;
}

function newRecipientId(): string {
  return `rcpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function fmtPHP(n: number): string {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

/** Short "Nov 26" form for collapsed summaries — manual y/m/d split (not `new Date(iso)`) to avoid a UTC-midnight day-shift in negative-offset timezones, same reasoning as `deliveryEstimateLabelFor` below. */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

function itemFieldsValid(f: ItemFields): boolean {
  const categoryValid = Boolean(f.category) && (f.category !== 'others' || Boolean(f.itemDescription.trim()));
  const declaredValueNum = Number(f.declaredValue);
  const declaredValueValid = f.merchandiseCod.enabled
    || f.itemProtectionTier === 'free'
    || f.declaredValue.trim() === ''
    || (Number.isFinite(declaredValueNum) && declaredValueNum >= 0);
  const codAmountNum = Number(f.merchandiseCod.amount);
  const codValid = !f.merchandiseCod.enabled
    || (f.merchandiseCod.amount.trim() !== '' && Number.isFinite(codAmountNum) && codAmountNum >= 0);
  const ownPackagingValid = f.pouchSize !== 'own' || isOwnPackagingDimsValid(f.ownPackagingDims);
  return categoryValid && declaredValueValid && codValid && ownPackagingValid;
}

function AddressLine({ address, placeholder }: { address: Address | null; placeholder: string }) {
  if (!address) return <p className="text-sm text-gray-400">{placeholder}</p>;
  return (
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-900 truncate">{address.name} · {address.mobileNumber}</p>
      <p className="text-xs text-gray-500 truncate">{[address.barangay, address.city, address.province].filter(Boolean).join(', ')}</p>
    </div>
  );
}

/**
 * Small circular step indicator (20px) before each section title — solid
 * blue + step number while current, solid green + checkmark once completed,
 * grey-outlined step number while pending. See `bookingSectionTone.ts`.
 */
function StepIndicator({ tone, step }: { tone: BookingSectionTone; step: number }) {
  if (tone === 'completed') {
    return (
      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
        <IconCheck className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  }
  if (tone === 'current') {
    return (
      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-semibold text-white">
        {step}
      </span>
    );
  }
  return (
    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-gray-300 text-[11px] font-semibold text-gray-400">
      {step}
    </span>
  );
}

/**
 * One collapsible section, its own `Card` — see this file's module docblock
 * for why. Reimplemented as a plain toggle header (rather than the shared
 * `AccordionItem`) so the header band itself can carry the current/
 * completed/pending tint full-bleed to the card's edges while the expanded
 * content underneath stays plain white — see the 2026-11-26 visual
 * refinement request this was built for.
 */
function SectionCard({
  open,
  onOpenChange,
  title,
  summary,
  tone,
  step,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Short collapsed-state summary, e.g. "Jamie Cruz → Maria Santos · Nov 26" — omitted while expanded. */
  summary: string;
  tone: BookingSectionTone;
  /** 1-based step number shown inside the indicator while not completed. */
  step: number;
  children: ReactNode;
}) {
  return (
    <Card className={bookingSectionToneCardClassName(tone)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={cn(
          'flex w-full items-center gap-3 rounded-t-xl px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          !open && 'rounded-b-xl',
        )}
      >
        <StepIndicator tone={tone} step={step} />
        <div className="min-w-0 flex-1">
          <span className="text-sm font-medium text-gray-900">{title}</span>
          {!open && <p className="mt-0.5 truncate text-xs font-normal text-gray-500">{summary}</p>}
        </div>
        {tone === 'completed' && !open ? (
          <IconPencil className="h-4 w-4 flex-shrink-0 text-gray-500" />
        ) : (
          <IconChevronDown className={cn('h-4 w-4 flex-shrink-0 text-gray-500 transition-transform', open && 'rotate-180')} />
        )}
      </button>
      {open && (
        <CardContent className="rounded-b-xl bg-white px-4 pb-4 pt-4">
          {children}
        </CardContent>
      )}
    </Card>
  );
}

export interface BookingAccordionFlowProps {
  accountId: string;
  uxVariant: BookingUxVariant;
  onUxVariantChange: (v: BookingUxVariant) => void;
  /** This variant has no wizard steps to walk back through (every section stays reachable), so Back always means "leave the page" — the caller owns the actual unsaved-work confirmation/navigation, same as it does for the Wizard's own header Back. */
  onBack: () => void;
  /** Mirrors `BookDelivery.tsx`'s own exit-guard arming — called on every real user edit (never on the background pickup-address prefill). */
  onDirty: () => void;
  /** Called once a booking is successfully confirmed, so the page-level exit guard stops treating the (now-submitted) data as unsaved work. */
  onConfirmed: () => void;
  /** Set by `BookDelivery.tsx` when rendering SDD's locked single-booking flow — see `BookingDeliverySection.tsx`'s own prop doc. Also hides the Wizard/Accordion prototype switcher, which doesn't apply to the SDD flow. */
  lockedServiceType?: DeliveryServiceType;
}

export function BookingAccordionFlow({ accountId, uxVariant, onUxVariantChange, onBack, onDirty, onConfirmed, lockedServiceType }: BookingAccordionFlowProps) {
  const navigate = useNavigate();
  const [openSection, setOpenSection] = useState<0 | 1 | 2>(0);
  // Brief, self-dismissing hint shown when a restricted section header is
  // tapped (e.g. "Complete Pickup & Delivery first.") — never a permanent
  // badge/icon, see `requestOpenSection` below.
  const [restrictedNotice, setRestrictedNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!restrictedNotice) return;
    const timer = setTimeout(() => setRestrictedNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [restrictedNotice]);

  const [pickupAddress, setPickupAddress] = useState<Address | null>(null);
  const [firstMile, setFirstMile] = useState<FirstMile>('pickup');
  const [serviceType, setServiceType] = useState<DeliveryServiceType>(lockedServiceType ?? 'standard');
  const [pickupDate, setPickupDate] = useState<string | null>(null);
  const [serviceable, setServiceable] = useState(true);

  const [recipients, setRecipients] = useState<RecipientEntry[]>([{ id: newRecipientId(), address: null, itemOverride: null }]);
  const [sharedItemDetails, setSharedItemDetails] = useState<ItemFields>(EMPTY_ITEM_FIELDS);
  const [customizingId, setCustomizingId] = useState<string | null>(null);

  const [feePayer, setFeePayer] = useState<FeePayer>('sender');
  const [senderPaymentMethod, setSenderPaymentMethod] = useState<SenderPaymentMethod>('cash_pickup');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherDiscount, setVoucherDiscount] = useState(0);

  // Single-mode address-form-open tracking (mirrors `BookDelivery.tsx`).
  const [recipientFormOpen, setRecipientFormOpen] = useState(false);
  const [pickupFormOpen, setPickupFormOpen] = useState(false);
  // Multi-mode picker drawer.
  const [picker, setPicker] = useState<{ kind: 'pickup' | 'recipient'; recipientId?: string } | null>(null);

  const multi = recipients.length > 1;
  const addressFormOpen = multi ? Boolean(picker) : (recipientFormOpen || pickupFormOpen);

  // Phase 1 parity with the Wizard: prefill pickup only, never overwrite a
  // user-made choice, never arm the dirty guard.
  useEffect(() => {
    if (pickupAddress) return;
    let active = true;
    getDefaultBookingAddresses(accountId).then(({ pickup }) => {
      if (active && pickup) setPickupAddress((prev) => prev ?? pickup);
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  // Same drop-off/Cash-on-Pickup reconciliation `BookDelivery.tsx` owns for the Wizard.
  useEffect(() => {
    if (firstMile === 'dropoff' && senderPaymentMethod === 'cash_pickup') {
      setSenderPaymentMethod('gcash_wallet');
    }
  }, [firstMile, senderPaymentMethod]);

  const markDirty = () => onDirty();

  const addRecipient = () => {
    setRecipients((prev) => [...prev, { id: newRecipientId(), address: null, itemOverride: null }]);
    markDirty();
  };

  const removeRecipient = (id: string) => {
    setRecipients((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((r) => r.id !== id);
      // Folding back to single-recipient mode: don't silently drop a
      // customization the user made while multiple recipients existed —
      // the remaining recipient's effective details become the new shared
      // details, since single mode always reads from `sharedItemDetails`.
      if (next.length === 1 && next[0].itemOverride) {
        setSharedItemDetails(next[0].itemOverride);
        next[0] = { ...next[0], itemOverride: null };
      }
      return next;
    });
    if (customizingId === id) setCustomizingId(null);
    markDirty();
  };

  const updateRecipientAddress = (id: string, address: Address) => {
    setRecipients((prev) => prev.map((r) => (r.id === id ? { ...r, address } : r)));
    markDirty();
  };

  const effectiveItemFor = (r: RecipientEntry): ItemFields => r.itemOverride ?? sharedItemDetails;

  const updateSharedItem = (patch: Partial<ItemFields>) => {
    setSharedItemDetails((prev) => ({ ...prev, ...patch }));
    markDirty();
  };

  const updateRecipientOverride = (id: string, patch: Partial<ItemFields>) => {
    setRecipients((prev) => prev.map((r) => {
      if (r.id !== id) return r;
      const base = r.itemOverride ?? sharedItemDetails;
      return { ...r, itemOverride: { ...base, ...patch } };
    }));
    markDirty();
  };

  const resetOverride = (id: string) => {
    setRecipients((prev) => prev.map((r) => (r.id === id ? { ...r, itemOverride: null } : r)));
    markDirty();
  };

  // ---- Validation (mirrors BookDelivery.tsx's logic, generalized to N recipients) ----
  const pickupComplete = isCompleteAddress(pickupAddress);
  const recipientsAddressComplete = recipients.every((r) => isCompleteAddress(r.address));
  const pickupDateRequired = firstMile === 'pickup' && (serviceType === 'standard' || serviceType === 'same_day');
  const pickupCutoffHour = serviceType === 'same_day' ? SAME_DAY_PICKUP_CUTOFF_HOUR : STANDARD_PICKUP_CUTOFF_HOUR;
  const pickupDateSet = Boolean(pickupDate);
  const pickupDateStale = pickupDateRequired && pickupDateSet && !isPickupDateSelectable(pickupDate!, pickupCutoffHour);
  const pickupDateComplete = !pickupDateRequired || (pickupDateSet && !pickupDateStale);
  const section0Valid = pickupComplete && recipientsAddressComplete && pickupDateComplete && !addressFormOpen
    && (!lockedServiceType || serviceable);

  const section1Valid = recipients.every((r) => itemFieldsValid(effectiveItemFor(r)));

  const canConfirm = section0Valid && section1Valid;

  // ---- Section tone (current/completed/pending) for the step indicators ----
  // The open section is always "current" regardless of its own validity
  // (including a completed section reopened for editing — it reverts to the
  // focused/blue treatment while expanded, per the 2026-11-26 request); a
  // closed section is "completed" once genuinely valid, else "pending".
  // Never derived from "has this section been visited" — only real form
  // validity. Review & Payment (index 2) is the one exception: it never
  // shows the green "completed" treatment while still on this page — being
  // valid only means Confirm Booking is enabled, not that the section is
  // done, since confirming is what actually completes it (2026-11-26
  // follow-up request).
  const sectionValid: [boolean, boolean, boolean] = [section0Valid, section1Valid, canConfirm];
  const sectionTone = (index: 0 | 1 | 2): BookingSectionTone => {
    if (index === 2) return openSection === 2 ? 'current' : 'pending';
    return openSection === index ? 'current' : (sectionValid[index] ? 'completed' : 'pending');
  };

  // ---- Sequential progression (2026-11-26 follow-up) ----
  // A section can only be opened once every section strictly before it is
  // valid — this alone covers every required case: section 0 has no
  // predecessor so it's always reopenable; reopening/editing a later
  // completed section stays allowed as long as everything before it still
  // holds; and breaking an earlier section while editing it immediately
  // re-restricts every section after it again (nothing here depends on
  // "visited" state, only live validity).
  const sectionTitle: [string, string, string] = ['Pickup & Delivery', 'Item Details', 'Review & Payment'];
  const firstInvalidBefore = (index: 0 | 1 | 2): number => {
    for (let i = 0; i < index; i++) {
      if (!sectionValid[i]) return i;
    }
    return -1;
  };
  const requestOpenSection = (index: 0 | 1 | 2) => {
    const blocker = firstInvalidBefore(index);
    if (blocker === -1) {
      setOpenSection(index);
      return;
    }
    setRestrictedNotice(`Complete ${sectionTitle[blocker]} first.`);
  };

  // Single source of truth for "why can't I confirm yet" — shown ONLY in the
  // sticky bottom bar (not repeated under each section's own Continue button
  // too, which is what the 2026-11-24 copy pass asked to stop doing).
  const confirmBlockReason = !pickupComplete
    ? 'Choose a complete pickup address to continue.'
    : !recipientsAddressComplete
    ? (multi ? 'Every recipient needs a complete address.' : 'Choose a complete recipient address to continue.')
    : addressFormOpen
    ? 'Save the address you’re editing to continue.'
    : (lockedServiceType && !serviceable)
    ? 'Same-Day Delivery isn’t available for this recipient’s address.'
    : pickupDateStale
    ? 'Your selected pickup date is no longer available — choose another.'
    : !pickupDateComplete
    ? 'Choose a pickup date to continue.'
    : !section1Valid
    ? (multi ? 'Finish item details for every recipient to continue.' : 'Finish item details to continue.')
    : undefined;

  const deliveryEstimateLabelFor = (recipientAddress: Address | null): string | undefined => {
    if (firstMile === 'dropoff') return undefined;
    if (serviceType === 'on_demand') return 'Within 40 minutes of pickup';
    if ((serviceType !== 'standard' && serviceType !== 'same_day') || !pickupDate) return undefined;
    const region = recipientAddress?.province ? classifyRegion(recipientAddress.province) : 'unknown';
    const [y, m, d] = pickupDate.split('-').map(Number);
    return estimateDeliveryDateRange(new Date(y, m - 1, d), serviceType, region).label;
  };

  const buildRecipientDraft = (r: RecipientEntry): BookingDraft => {
    const f = effectiveItemFor(r);
    return {
      pickupAddressId: pickupAddress?.id ?? null,
      pickupAddress,
      recipientAddressId: r.address?.id ?? null,
      recipientAddress: r.address,
      firstMile,
      serviceType,
      pickupDate,
      pouchSize: f.pouchSize,
      ownPackagingDims: f.ownPackagingDims,
      itemDescription: f.itemDescription,
      declaredValue: f.declaredValue,
      itemProtectionTier: f.itemProtectionTier,
      merchandiseCod: f.merchandiseCod,
      feePayer,
      senderPaymentMethod,
      voucherCode: '',
      voucherDiscount: 0,
    };
  };

  const perRecipient = useMemo(
    () => recipients.map((r) => {
      const draft = buildRecipientDraft(r);
      return { recipient: r, draft, totals: computeBookingTotals(draft) };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipients, pickupAddress, firstMile, serviceType, pickupDate, feePayer, senderPaymentMethod, sharedItemDetails],
  );

  const sumBaseFee = perRecipient.reduce((s, p) => s + p.totals.baseFee, 0);
  const sumSurcharge = perRecipient.reduce((s, p) => s + p.totals.serviceSurcharge, 0);
  const sumProtection = perRecipient.reduce((s, p) => s + p.totals.itemProtection, 0);
  const sumShippingRaw = sumBaseFee + sumSurcharge;
  const sumCod = perRecipient.reduce((s, p) => s + p.totals.codAmount, 0);
  const grandTotal = Math.max(sumShippingRaw + sumProtection - voucherDiscount, 0);

  // A lightweight stand-in `BookingDraft` purely so `BookingFeeBreakdownContent`
  // (shared, unmodified) can read/write `feePayer`/`senderPaymentMethod`/
  // `voucherCode` the exact same way it does for the Wizard — real per-
  // shipment totals are supplied separately via `summaryTotals` below, never
  // derived from this stand-in.
  const summaryDraft: BookingDraft = {
    pickupAddressId: pickupAddress?.id ?? null,
    pickupAddress,
    recipientAddressId: recipients[0]?.address?.id ?? null,
    recipientAddress: recipients[0]?.address ?? null,
    firstMile,
    serviceType,
    pickupDate,
    pouchSize: 'small',
    ownPackagingDims: EMPTY_OWN_PACKAGING_DIMS,
    itemDescription: '',
    declaredValue: '',
    itemProtectionTier: 'free',
    merchandiseCod: { enabled: sumCod > 0, amount: String(sumCod) },
    feePayer,
    senderPaymentMethod,
    voucherCode,
    voucherDiscount,
  };
  const summaryTotals = {
    baseFee: sumBaseFee,
    serviceSurcharge: sumSurcharge,
    shipping: sumShippingRaw,
    itemProtection: sumProtection,
    coveredValue: 0,
    discount: voucherDiscount,
    total: grandTotal,
    codAmount: sumCod,
  };

  // Navigates to the exact same Booking Confirmation screen the Wizard uses
  // (`BookDeliverySuccess.tsx`) rather than rendering its own inline success
  // view, so the two flows end in an identical place (2026-11-27 request).
  // Only the first recorded entry is shown — multi-recipient confirmation is
  // currently unreachable anyway (`MULTI_RECIPIENT_ENABLED`); re-enabling it
  // would need that screen's own multi-shipment handling, not a local one here.
  const handleConfirm = () => {
    if (!canConfirm) return;
    const entries = perRecipient.map(({ recipient, draft, totals }) =>
      recordBookingConfirmation(accountId, draft, totals.total, totals.codAmount, deliveryEstimateLabelFor(recipient.address)));
    onConfirmed();
    navigate('/dashboard/book-delivery/success', { state: { bookingId: entries[0].id } });
  };

  // ---- Compact collapsed-section summaries ("A → B · date", "pouch · COD status", "total") ----
  const pickupDeliverySummary = useMemo(() => {
    const pickupName = pickupAddress?.name ?? 'Pickup';
    const recipientPart = multi
      ? `${recipients.filter((r) => r.address).length}/${recipients.length} recipients`
      : (recipients[0]?.address?.name ?? 'Recipient');
    const datePart = firstMile === 'dropoff' ? 'Drop-off' : (pickupDate ? shortDate(pickupDate) : undefined);
    return `${pickupName} → ${recipientPart}${datePart ? ` · ${datePart}` : ''}`;
  }, [pickupAddress, recipients, multi, firstMile, pickupDate]);

  const itemDetailsSummary = useMemo(() => {
    const pouchLabel = getPackagingLabel(sharedItemDetails.pouchSize);
    if (!multi) {
      const codText = sharedItemDetails.merchandiseCod.enabled
        ? `COD ${fmtPHP(Number(sharedItemDetails.merchandiseCod.amount) || 0)}`
        : 'No COD';
      return `${pouchLabel} · ${codText}`;
    }
    const customized = recipients.filter((r) => r.itemOverride).length;
    return customized > 0 ? `${pouchLabel} shared · ${customized} customized` : `${pouchLabel} shared`;
  }, [multi, sharedItemDetails, recipients]);

  const addressSection = (
    <BookingAddressSection
      accountId={accountId}
      pickupAddress={pickupAddress}
      recipientAddress={recipients[0]?.address ?? null}
      onPickupChange={(a) => { setPickupAddress(a); markDirty(); }}
      onRecipientChange={(a) => updateRecipientAddress(recipients[0].id, a)}
      onRecipientFormOpenChange={setRecipientFormOpen}
      onPickupFormOpenChange={setPickupFormOpen}
      onDirty={markDirty}
    />
  );

  return (
    <div className="mx-auto w-full max-w-2xl pb-28">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="flex-shrink-0 -ml-1.5 flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <IconChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="truncate text-lg font-semibold text-gray-900 lg:text-2xl lg:font-bold">
            {lockedServiceType === 'same_day' ? 'Book a Same-Day Delivery' : 'Book a delivery'}
          </h1>
        </div>
        {/* Wizard/Accordion is Standard Delivery's own prototype switcher — not applicable to the SDD flow, which is Accordion-only (see BookDelivery.tsx). */}
        {!lockedServiceType && <BookingUxSwitcher value={uxVariant} onChange={onUxVariantChange} className="flex-shrink-0" />}
      </div>

      <div className="space-y-3">
        <SectionCard
          open={openSection === 0}
          onOpenChange={(o) => { if (o) requestOpenSection(0); }}
          title="Pickup & Delivery"
          summary={pickupDeliverySummary}
          tone={sectionTone(0)}
          step={1}
        >
          <div className="space-y-3">
            {!multi ? (
              <>
                {addressSection}
                {MULTI_RECIPIENT_ENABLED && (
                  <button
                    type="button"
                    onClick={addRecipient}
                    className="flex items-center gap-1.5 text-sm font-semibold text-blue-600"
                  >
                    <IconPlus className="h-3.5 w-3.5" /> Add another recipient
                  </button>
                )}
              </>
            ) : (
              <>
                <Card>
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">Pickup address</p>
                        <AddressLine address={pickupAddress} placeholder="Not set" />
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setPicker({ kind: 'pickup' })}>
                        {pickupAddress ? 'Change' : 'Set'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  {recipients.map((r, i) => (
                    <Card key={r.id}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex items-center gap-1.5">
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Recipient {i + 1}</p>
                              {r.address && (
                                <Badge variant={labelColors[r.address.label] || 'default'} className="text-[10px] px-1.5 py-0 capitalize">
                                  {getDisplayLabel(r.address)}
                                </Badge>
                              )}
                            </div>
                            <AddressLine address={r.address} placeholder="Tap to add" />
                          </div>
                          <div className="flex flex-shrink-0 items-center gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => setPicker({ kind: 'recipient', recipientId: r.id })}>
                              {r.address ? 'Change' : 'Set'}
                            </Button>
                            {recipients.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeRecipient(r.id)}
                                aria-label={`Remove recipient ${i + 1}`}
                                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <IconTrash className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {MULTI_RECIPIENT_ENABLED && (
                  <button
                    type="button"
                    onClick={addRecipient}
                    className="flex items-center gap-1.5 text-sm font-semibold text-blue-600"
                  >
                    <IconPlus className="h-3.5 w-3.5" /> Add recipient
                  </button>
                )}
              </>
            )}

            <BookingDeliverySection
              accountId={accountId}
              recipientAddress={recipients[0]?.address ?? null}
              firstMile={firstMile}
              onFirstMileChange={(v) => { setFirstMile(v); markDirty(); }}
              serviceType={serviceType}
              onServiceTypeChange={(v) => { setServiceType(v); markDirty(); }}
              pickupDate={pickupDate}
              onPickupDateChange={(v) => { setPickupDate(v); markDirty(); }}
              lockedServiceType={lockedServiceType}
              onServiceabilityChange={setServiceable}
            />

            <Button variant="outline" className="w-full text-gray-900" disabled={!section0Valid} onClick={() => requestOpenSection(1)}>
              Continue
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          open={openSection === 1}
          onOpenChange={(o) => { if (o) requestOpenSection(1); }}
          title="Item Details"
          summary={itemDetailsSummary}
          tone={sectionTone(1)}
          step={2}
        >
          <div className="space-y-3">
            {!multi ? (
              <BookingItemDetailsSection
                bare
                firstMile={firstMile}
                itemDescription={sharedItemDetails.itemDescription}
                onItemDescriptionChange={(v) => updateSharedItem({ itemDescription: v })}
                category={sharedItemDetails.category}
                onCategoryChange={(c) => updateSharedItem(categoryChangePatch(c))}
                pouchSize={sharedItemDetails.pouchSize}
                onPouchSizeChange={(v) => updateSharedItem({ pouchSize: v })}
                ownPackagingDims={sharedItemDetails.ownPackagingDims}
                onOwnPackagingDimsChange={(v) => updateSharedItem({ ownPackagingDims: v })}
                declaredValue={sharedItemDetails.declaredValue}
                onDeclaredValueChange={(v) => updateSharedItem({ declaredValue: v })}
                codEnabled={sharedItemDetails.merchandiseCod.enabled}
                codAmount={sharedItemDetails.merchandiseCod.amount}
                onCodChange={(enabled, amount) => updateSharedItem({ merchandiseCod: { enabled, amount } })}
                itemProtectionTier={sharedItemDetails.itemProtectionTier}
                onItemProtectionTierChange={(v) => updateSharedItem({ itemProtectionTier: v })}
              />
            ) : (
              <>
                <p className="text-xs text-gray-500">Shared details — applies to all unless customized below.</p>
                <BookingItemDetailsSection
                  bare
                  firstMile={firstMile}
                  itemDescription={sharedItemDetails.itemDescription}
                  onItemDescriptionChange={(v) => updateSharedItem({ itemDescription: v })}
                  category={sharedItemDetails.category}
                  onCategoryChange={(c) => updateSharedItem(categoryChangePatch(c))}
                  pouchSize={sharedItemDetails.pouchSize}
                  onPouchSizeChange={(v) => updateSharedItem({ pouchSize: v })}
                  ownPackagingDims={sharedItemDetails.ownPackagingDims}
                  onOwnPackagingDimsChange={(v) => updateSharedItem({ ownPackagingDims: v })}
                  declaredValue={sharedItemDetails.declaredValue}
                  onDeclaredValueChange={(v) => updateSharedItem({ declaredValue: v })}
                  codEnabled={sharedItemDetails.merchandiseCod.enabled}
                  codAmount={sharedItemDetails.merchandiseCod.amount}
                  onCodChange={(enabled, amount) => updateSharedItem({ merchandiseCod: { enabled, amount } })}
                  itemProtectionTier={sharedItemDetails.itemProtectionTier}
                  onItemProtectionTierChange={(v) => updateSharedItem({ itemProtectionTier: v })}
                />

                <p className="pt-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">Per recipient</p>
                <div className="space-y-2">
                  {recipients.map((r, i) => {
                    const effective = effectiveItemFor(r);
                    const pouchLabel = getPackagingLabel(effective.pouchSize);
                    const isCustomizing = customizingId === r.id;
                    return (
                      <Card key={r.id}>
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-900 truncate">{r.address?.name ?? `Recipient ${i + 1}`}</p>
                              <p className="text-xs text-gray-500 truncate">
                                {pouchLabel}
                                {r.itemOverride && <span className="ml-1 font-medium text-blue-600">· customized</span>}
                              </p>
                            </div>
                            <div className="flex flex-shrink-0 gap-1.5">
                              {r.itemOverride && (
                                <Button size="sm" variant="outline" onClick={() => resetOverride(r.id)}>Reset</Button>
                              )}
                              <Button size="sm" variant="outline" onClick={() => setCustomizingId(isCustomizing ? null : r.id)}>
                                {isCustomizing ? 'Close' : 'Customize'}
                              </Button>
                            </div>
                          </div>
                          {isCustomizing && (
                            <div className="mt-3 border-t border-gray-100 pt-3">
                              <BookingItemDetailsSection
                                bare
                                firstMile={firstMile}
                                itemDescription={effective.itemDescription}
                                onItemDescriptionChange={(v) => updateRecipientOverride(r.id, { itemDescription: v })}
                                category={effective.category}
                                onCategoryChange={(c) => updateRecipientOverride(r.id, categoryChangePatch(c))}
                                pouchSize={effective.pouchSize}
                                onPouchSizeChange={(v) => updateRecipientOverride(r.id, { pouchSize: v })}
                                ownPackagingDims={effective.ownPackagingDims}
                                onOwnPackagingDimsChange={(v) => updateRecipientOverride(r.id, { ownPackagingDims: v })}
                                declaredValue={effective.declaredValue}
                                onDeclaredValueChange={(v) => updateRecipientOverride(r.id, { declaredValue: v })}
                                codEnabled={effective.merchandiseCod.enabled}
                                codAmount={effective.merchandiseCod.amount}
                                onCodChange={(enabled, amount) => updateRecipientOverride(r.id, { merchandiseCod: { enabled, amount } })}
                                itemProtectionTier={effective.itemProtectionTier}
                                onItemProtectionTierChange={(v) => updateRecipientOverride(r.id, { itemProtectionTier: v })}
                              />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}

            <Button variant="outline" className="w-full text-gray-900" disabled={!section1Valid} onClick={() => requestOpenSection(2)}>
              Continue
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          open={openSection === 2}
          onOpenChange={(o) => { if (o) requestOpenSection(2); }}
          title="Review & Payment"
          summary={`${fmtPHP(grandTotal)} total`}
          tone={sectionTone(2)}
          step={3}
        >
          {/* Plain divided rows, not stacked cards-in-a-card — see this file's
              2026-11-24 density-pass note in the module docblock. */}
          <div className="divide-y divide-gray-100">
            <div className="py-3">
              <p className="truncate text-sm font-medium text-gray-900">
                {pickupAddress?.name ?? 'Pickup not set'} → {recipients[0]?.address?.name ?? 'Recipient not set'}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                {firstMile === 'pickup' ? <IconTruckDelivery className="h-3 w-3" /> : <IconBuildingStore className="h-3 w-3" />}
                {firstMile === 'pickup' ? 'Rider Pickup' : 'Drop-off'}
                {firstMile === 'pickup' && pickupDate ? ` · ${shortDate(pickupDate)}` : ''}
              </p>
            </div>

            {perRecipient.map(({ recipient, totals }, i) => {
              const effective = effectiveItemFor(recipient);
              const pouchLabel = getPackagingLabel(effective.pouchSize);
              return (
                <div key={recipient.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    {multi && <p className="text-[11px] text-gray-400">Shipment {i + 1} of {recipients.length}</p>}
                    <p className="truncate text-sm text-gray-700">
                      {pouchLabel}{effective.merchandiseCod.enabled ? ` · COD ${fmtPHP(Number(effective.merchandiseCod.amount) || 0)}` : ''}
                    </p>
                  </div>
                  <span className="flex-shrink-0 text-sm font-semibold text-gray-900">{fmtPHP(totals.total)}</span>
                </div>
              );
            })}

            <div className="py-3">
              <BookingFeeBreakdownContent
                draft={summaryDraft}
                onChange={(patch) => {
                  if (patch.feePayer !== undefined) setFeePayer(patch.feePayer);
                  if (patch.senderPaymentMethod !== undefined) setSenderPaymentMethod(patch.senderPaymentMethod);
                  if (patch.voucherCode !== undefined) setVoucherCode(patch.voucherCode);
                  if (patch.voucherDiscount !== undefined) setVoucherDiscount(patch.voucherDiscount);
                  markDirty();
                }}
                totals={summaryTotals}
                showFinalTotal
              />
            </div>
          </div>
        </SectionCard>
      </div>

      {multi && picker && (
        <BookingAddressPickerDrawer
          accountId={accountId}
          open
          onClose={() => setPicker(null)}
          title={picker.kind === 'pickup' ? 'Choose a pickup address' : 'Choose a recipient address'}
          customLabel={picker.kind === 'pickup' ? 'Pickup' : 'Recipient'}
          onSelect={(addr) => {
            if (picker.kind === 'pickup') {
              setPickupAddress(addr);
            } else if (picker.recipientId) {
              updateRecipientAddress(picker.recipientId, addr);
            }
            markDirty();
          }}
        />
      )}

      {/* Brief, self-dismissing hint for a blocked section tap (see
          `requestOpenSection`) — never a persistent badge/icon, just a toast
          that clears itself after a couple of seconds. */}
      {restrictedNotice && (
        <div className="fixed inset-x-0 bottom-20 z-50 flex justify-center px-4" role="status" aria-live="polite">
          <div className="rounded-full bg-gray-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {restrictedNotice}
          </div>
        </div>
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-gray-200 px-4 pt-2.5 space-y-2 lg:left-auto lg:w-full"
        style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500">Total{recipients.length > 1 ? ` · ${recipients.length} shipments` : ''}</p>
            <p className="text-base font-bold text-gray-900">{fmtPHP(grandTotal)}</p>
          </div>
          <Button className="flex-shrink-0" onClick={handleConfirm} disabled={!canConfirm}>
            Confirm Booking
          </Button>
        </div>
        {!canConfirm && confirmBlockReason && (
          <p className="mx-auto max-w-2xl text-xs text-red-600">{confirmBlockReason}</p>
        )}
      </div>
    </div>
  );
}
