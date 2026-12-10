# Open Questions

Questions or assumptions that need client confirmation before the backend is built or the app is deployed.

---

## 1. Payment allocation rule (payment → installment matching)

**Assumption made:** Payments clear the **oldest unpaid installment first**. If a payment is more than one installment, the excess carries forward to the next. A short payment leaves a balance on the same installment.

**Status:** Implemented as the isolated pure function `allocatePayment()` in `src/lib/installments.ts`. Changing the rule requires editing that one function only.

**Question for client:** Is this the correct rule? Alternative: pay any specific installment the client nominates.

---

## 2. Overdue reminder repeat interval

**Assumption made:** Reminders repeat every **3 days** after the due date until paid or paused.

**Status:** This is set in Settings as a user-editable field, with a "to be confirmed with client" helper text. The default of 3 days is a placeholder.

**Question for client:** How often should overdue reminders repeat?

---

## 3. WhatsApp reminder delivery mechanism

**Assumption made:** This frontend generates `wa.me` links for the staff to send manually. The spec says automatic reminders are sent by the backend. The Reminder Log page shows Queued/Sent/Delivered/Failed status columns.

**Status:** The backend integration point is `src/data/repositories/index.ts` → `ReminderLogRepository`. The mock implementation only tracks status locally.

**Question for client:** Which WhatsApp API will the backend use — WhatsApp Business API (Meta), Twilio, or another provider? This determines what the backend Edge Function needs.

---

## 4. Payment reversal workflow

**Assumption made:** Payments are append-only. A "Reverse Payment" creates an offsetting entry with a required reason. Reversed entries show struck-through in the payments list. There is no edit or delete.

**Status:** Implemented in `paymentRepo.reverse()`. The UI shows a "Reverse" action on the Payments page with a required reason field.

**Question for client:** Is this acceptable, or do staff need to actually delete payments?

---

## 5. CNIC masking and audit

**Assumption made:** CNIC numbers are masked by default (`35202-*******-1`). Clicking "Reveal" shows the full number and logs the action to the audit trail with admin name and timestamp.

**Status:** Implemented. Audit entries are stored in `hm_audit_entries` via `auditRepo.log()`.

**Question for client:** Should there be a time limit on how long a CNIC stays revealed? Should repeated reveals by the same admin be suppressed from the audit log?

---

## 6. Machine "available" vs. sold tracking

**Assumption made:** Machines have three statuses: `available`, `on-installment`, `sold`. When a sale is created, the machine status updates to `on-installment`. "Sold" is not set by any current workflow — it would apply after the last installment is paid.

**Status:** The `MachineStatus` type includes `sold`, but no automatic transition to `sold` on sale completion is implemented.

**Question for client:** Should the machine automatically become `sold` when all installments are paid? Or is `on-installment` → `sold` a manual step?

---

## 7. Multiple sales per customer / per machine

**Assumption made:** A machine can only be on one active sale at a time. A customer can have multiple active sales (different machines). The UI shows all of a customer's sales on their profile.

**Status:** No validation prevents creating a second sale for a machine that is already `on-installment`. This should be enforced at the backend layer.

**Question for client:** Confirm: a machine can only be sold once at a time, correct?

---

## 8. Admin account management

**Assumption made:** There is no self-service password reset. An admin with access to Settings can reset another admin's password. Deactivating an admin immediately ends their session.

**Status:** The Settings page has an "Admin accounts" section (stub in current build). The `adminRepo.deactivate()` sets `isActive: false`.

**Question for client:** Should there be an email-based password reset, or is an admin-managed reset sufficient for 2–3 people?

---

## 9. Partial payment on overdue installment

**Assumption made:** If an installment is overdue and partially paid, it stays in `overdue` status until the remaining amount is zero.

**Status:** Implemented as described. The `remainingAmount` is shown separately from `amountDue` in the UI.

---

## 10. Currency rounding

**Assumption made:** All amounts are stored as **integers in rupees** (no paisas). The `Math.floor()` function distributes principal into equal installments, with the remainder (at most `numberOfMonths - 1` rupees) added to the last installment.

**Question for client:** Confirm that paise are never used in this business.

---

## 11. Document upload in New Sale wizard

**Assumption made:** The document upload in Step 4 of New Sale currently only captures the stamp paper *number*. The actual file upload happens on the Customer Detail page (Documents tab) after the sale is created.

**Status:** This is a UX simplification. If the client needs to upload the document during sale creation, this needs to be built.

---

## 12. Voice note storage

**Assumption made:** Voice notes are stored as `audio/webm` (Chrome/Firefox) or `audio/mp4` (Safari) blob URLs in the mock layer. In production with Supabase, these will be uploaded to Supabase Storage.

**Question for client:** Is there a maximum file size or duration limit for voice recordings?

---

## 13. Search: Urdu-script input

**Assumption made:** The search field uses `dir="auto"` so Urdu names typed in Nastaliq script are supported. The search normalization handles English transliterations but not full Urdu text search.

**Question for client:** Will staff search using Urdu script, English names, or both? If Urdu script search is needed, a full-text search index on the backend (Postgres `pg_trgm`) should be planned.

---

## 14. Cheque bounce / dishonored payments

**Assumption made:** No special handling for bounced cheques. A bad cheque payment would be corrected via the "Reverse Payment" flow.

**Question for client:** Is this acceptable, or is there a need for a "Cheque bounced" status?


---

## 15. Public dealership details (`src/config/business.ts`)

**Assumption made:** Public landing page details (`name`, `shortName`, `phone`, `whatsapp`, `address`, `city`, `openingHours`, `heroHeadline`, `heroSubtitle`) are stored in `src/config/business.ts` using explicit `PLACEHOLDER` strings. `warnIfPlaceholdersInDev()` logs a single warning in `import.meta.env.DEV` only so production preview builds have zero console warnings. A watermark-free sample yard photograph (`src/assets/dealership-yard.jpg`) is wired into `BUSINESS_CONFIG.yardImageUrl`, and the Google Maps pin (`https://goo.gl/maps/WaJ1EioKKeURZ56E6?g_st=awb`, coordinates `34.489387, 71.901321`) is wired into `BUSINESS_CONFIG.mapUrl` and `mapEmbedUrl`.

**Question for client:** Please provide the real dealership name, phone number, WhatsApp number, physical address, opening hours, and yard/machine photos before going live.

---

## 16. Dashboard KPI display format

**Assumption made:** In the dark summary panel, the 30px/40px primary KPI figures use compact Lakh/Crore notation (`Rs 77.4L`) with the full exact rupee amount (`Rs 7,744,436`) shown directly underneath so the large numerals never overflow 2-column mobile cards at 320px–360px.

**Question for client:** Is Lakh/Crore compact formatting (`L` / `Cr`) with the exact amount below preferred for shop staff?

---

## 17. Responsive layout breakpoints (`DataRow` and `Customers` table)

**Assumption made:**
- `DataRow` switches between the 5-column horizontal grid and the two-part card layout using a CSS `@container` threshold (`800px`), so rows inside the Dashboard's narrower left column (`608px–744px` next to the `360px` right column) never squeeze customer names.
- At `320px` viewport width (`< 360px`), `DataRow`'s bottom action row uses `grid-cols-[auto_minmax(0,1fr)]` so `Remind` and `Receive payment` never clip; at `360px+` it uses equal-width `grid-cols-2`.
- On `CustomersPage`, the 6-column table renders at `xl` (`1280px+`) where the content area is `952px+` wide, and uses 1- or 2-column cards below `1280px` so column headers and customer names never clip at `1024px`.

---

## 18. Mobile TopBar and Floating Action Button (FAB) visibility

**Assumption made:** On mobile (`< 1024px`), the TopBar shows page title, Search button, and Account avatar menu; the language switch sits in the Account menu, More sheet, and Settings so 320px–360px headers remain uncluttered. The labeled FAB only renders on primary list/dashboard routes and hides automatically when a sheet/dialog or form input is focused, as well as on detail, settings, and form/wizard pages.

---

## 19. `Money` prefix contrast & minimum font size

**Assumption made:** Instead of lowering foreground opacity (`opacity-80`) on the `Rs` prefix—which dropped green `#0F6A3C` on white to `4.27:1`—`Money` uses `font-medium` and `text-[max(14px,0.78em)]` at full foreground color so all text satisfies WCAG AA (`>= 4.5:1`) and remains `>= 14px`.

---

## 20. Urdu translations and dynamic allocation messages

**Assumption made:** All UI strings in `src/locales/ur.json` were drafted in simple spoken-style Urdu and catalogued in `URDU_REVIEW.md` for native-speaker verification. Dynamic allocation descriptions returned by `allocatePayment()` in `src/lib/installments.ts` remain in English until the allocation rule is finalized with the client.

---

## 21. Seed versioning (`hm_seed_version = 'v2'`)

**Assumption made:** `src/data/repositories/mock.ts` tracks `hm_seed_version = 'v2'` in `localStorage` so browsers holding earlier `v1` seed data automatically refresh once to the realistic spread of due dates and amounts.

---

## 22. Total paid vs. total price on `CustomerDetailPage`

**Assumption made:** `getSaleTotals()` sums installment payments only (excluding the initial `downPaymentRs`), matching the pre-existing calculation in `src/lib/installments.ts`.
