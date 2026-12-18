# Blessings — Design Guide v1.0

> Single source of truth for UI. Each app's `src/theme/` mirrors §1 exactly (token names identical across domains). Agents never invent values; missing value → propose an addition here first. Visual reference: prototype v1.5 (`prototype/`), whose `<domain>/theme/source/*.json` files are the machine-readable origin of these tokens.

- **Brand status:** CKR-proposed draft (Intake v1.0 draft, Tokens v1.0). Client logo artwork and colour approval pending — treat colours as tokens so a change is a theme edit only.
- **Domains and looks:** Parent app = **branded** · Therapist app = **branded** · Front desk panel = **neutral** · Super admin panel = **neutral** · Public questionnaire page = branded (light).

## 1. Foundations (tokens)

### 1.1 Colour — primitives

| Scale | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|---|
| primary (teal) | #E8F5F4 | #C9E8E6 | #98D2CE | #5FB5B0 | #2E9893 | #147F7D | **#0F6E6E** | #0C5959 | #0A4747 | #073434 |
| accent (sunrise) | #FEF6E9 | #FDE8C6 | #FBD28F | #F8BA59 | **#F4A230** | #E08A15 | #B96D0E | #8F530C | | |
| neutral (0 = #FFFFFF) | #F7F8FA | #EEF1F4 | #E1E6EB | #C9D1D9 | #9AA5B1 | #6B7785 | #4B5563 | #374151 | #1F2937 | **#16263F** (ink) |
| green | #E9F7EF | | | | | | #15803D | #166534 | | |
| red | #FDECEC | | | | | | #C62828 | #A61B1B | | |
| amber | #FFF6E5 | | | | | | #B45309 | | | |
| blue | #EAF2FD | | | | | | #1D5FBF | | | |

### 1.2 Colour — semantic (components use only these names)

| Token | Light value | Usage |
|---|---|---|
| `bgApp` | neutral-0 (apps) / neutral-50 (panels) | Screen background |
| `bgSurface` | neutral-0 | Cards, sheets, inputs, table body |
| `bgSunken` | neutral-50 | Grouped list background, input fill |
| `bgBand` | neutral-100 | Section bands, table header |
| `bgOverlay` | rgba(15,23,42,0.48) | Behind sheets/modals |
| `bgBrandSoft` | primary-50 | Selected chips, info tiles |
| `bgAccentSoft` | accent-50 | Highlights |
| `textPrimary` | neutral-900 | Headings, body |
| `textSecondary` | neutral-600 | Meta, captions |
| `textMuted` | neutral-500 | Placeholders, disabled labels |
| `textInverse` | neutral-0 | On primary / app bar |
| `textBrand` | primary-700 | Links, secondary buttons |
| `border` / `borderStrong` | neutral-200 / neutral-300 | Dividers, inputs |
| `actionPrimary` / `actionPrimaryPressed` / `actionPrimarySoft` | primary-600 / primary-700 / primary-50 | Primary button, active tab, focus fill |
| `accent` / `focus` | accent-400 | Badges, focus ring |
| `success` / `successBg` | green-700 / green-50 | Paid, Verified, Attended, Present |
| `warning` / `warningBg` | amber-600 / amber-50 | Due, Pending verification, Late |
| `error` / `errorBg` | red-600 / red-50 | Overdue, Rejected, Absent, health alert |
| `info` / `infoBg` | blue-600 / blue-50 | Booked, Link sent |

Dark mode: not shipped in version 1; tokens keep a `dark` column slot in `colors.js` (copy light values) so it can be added without touching screens. Never use pure black.

**Status → badge tone (single map in `src/theme/components.js`):** Paid, Verified, Entered, Attended, Joined, Converted, Present → success · Due, Pending, Awaiting verification, Late, Follow-up, Link sent → warning · Overdue, Rejected, No-show, Absent, Not interested, Cancelled → error · Booked, Appointment booked, New, Arrived, On leave → info · Paused, Discharged, Inactive, Not started → neutral.

### 1.3 Typography

Font: **Plus Jakarta Sans** (Google Fonts, OFL) — weights 500, 600, 700, 800; linked natively in RN (`react-native-asset`), `@fontsource/plus-jakarta-sans` on web. Mono: JetBrains Mono (IDs, UTR, receipt numbers). No weight below 500 in apps (sharp text on low-end Android).

| Token | Size / line height | Weight | Usage |
|---|---|---|---|
| `display` | 28 / 34 | 800 | Amount due hero, big numbers |
| `h1` | 22 / 28 | 700 | Screen titles (tab roots), panel page titles |
| `h2` | 18 / 24 | 700 | Section titles |
| `h3` | 16 / 22 | 600 | Card / row titles |
| `body` | 15 / 22 | 500 | Default text (never smaller in apps) |
| `bodyStrong` | 15 / 22 | 600 | Labels, emphasis |
| `caption` | 13 / 18 | 500 | Meta, helper text |
| `micro` | 12 / 16 | 600 | Badges, table header (panels) |
| `button` | 16 / 20 | 700 | Buttons (apps); panels use 14/20 600 |
| `price` | 15–28 | 700, tabular numbers | Amounts — never wrap |

### 1.4 Spacing, radius, elevation, sizing

- Spacing scale: `4, 8, 12, 16, 20, 24, 32, 40` (`space1…space8`); screen gutter **16** everywhere; between form fields 16; between sections 24.
- Radius: `sm 8` (inputs, chips) · `md 12` (buttons, cards) · `lg 16` (sheets top, modals) · `xl 20` (phone-level containers) · `pill 999` (badges, avatars).
- Elevation: `e1` 0 1 2 rgba(22,38,63,.06) / Android 1 · `e2` 0 4 12 rgba(22,38,63,.08) / 4 · `e3` 0 12 32 rgba(22,38,63,.16) / 12. Prefer full-bleed rows + dividers over cards.
- Sizing: touch target **48** (min 44) · icon tab 26 · app bar 24 · row 24 · inline 18 · avatar 36/44/64 · button height 52 (apps), 40 (panels and small) · app bar 56 + safe area · tab bar 64 + safe area · sticky CTA zone 52 + 16 padding.

### 1.5 Motion & haptics

`fast 120 ms` (press), `base 200 ms` (push/fade), `sheet 260 ms`; easing `cubic-bezier(0.2, 0, 0, 1)`. Reanimated only; respect reduced motion; nothing > 500 ms. Haptics (`react-native-haptic-feedback`): selection on tab/chip, impactLight on primary CTA, notificationSuccess on payment success / QR submitted / check-in, notificationError on payment failure.

### 1.6 Iconography (locked)

**Tabler Icons** only — `@tabler/icons-react-native` (apps), `@tabler/icons-react` (web); outline, stroke **1.75**; filled variant only for the active tab. No emoji, no PNG icons, no other set.

| Action / meaning | Icon |
|---|---|
| Home tab / Fees tab / Sessions tab / Learn tab | `IconHome` / `IconWallet` / `IconCalendarWeek` / `IconBrandYoutube` |
| Today / Students / My log / Profile (therapist tabs) | `IconSun` / `IconUsers` / `IconListCheck` / `IconUserCircle` |
| Pay online / Pay by QR / receipt | `IconCreditCard` / `IconQrcode` / `IconReceipt2` |
| Upload screenshot / file attached | `IconPhotoUp` / `IconPhotoCheck` |
| Verified / pending / rejected | `IconCircleCheck` / `IconClockHour4` / `IconAlertCircle` |
| Health alert / medicines / diagnosis | `IconAlertTriangle` / `IconPill` / `IconStethoscope` |
| Check in / check out | `IconLogin2` / `IconLogout2` |
| Leave | `IconBeach` |
| Enquiries / appointments / questionnaire | `IconPhoneCall` / `IconCalendarEvent` / `IconClipboardText` |
| Notifications / menu / back / close | `IconBell` / `IconMenu2` / `IconChevronLeft` / `IconX` |
| Search / filter / export | `IconSearch` / `IconAdjustmentsHorizontal` / `IconDownload` |
| Lock (view only) | `IconLock` / `IconEye` |

## 2. Layout & navigation

### 2.1 Mobile apps (native, not web)
- App bar: **solid `actionPrimary`** with `textInverse` title and icons, status bar same colour (light content); content never scrolls under it.
- Bottom tabs (icon + label always, active = filled icon + `actionPrimary`): Parent **Home · Fees · Sessions · Learn**; Therapist **Today · Students · My log · Learn · Profile**. Tabs hidden on flow/result screens.
- Parent drawer from ☰ on tab roots: profile header (child avatar, name, admission no.), Child profile, Receipts, Attendance & hours, Notifications, Change password, Help & centre contact, Log out, app version.
- Navigation choice: content = stack push · task (pay, mark, apply leave) = flow/modal with Close · choice/filter/picker = bottom sheet · irreversible = dialog (max 2 buttons).
- Primary buttons full width, 52 high, label only (no arrows), one line, inside the sticky footer zone.
- Every screen is `<Screen>` (safe areas + keyboard + sticky CTA): edges from SCREEN-MAP notes. Inputs use `react-native-keyboard-controller` via `<Screen variant="form">` only.
- No visible scrollbars; pull-to-refresh on lists; skeletons shaped like content.

### 2.2 Web panels
- Desktop-first ≥ 1280 px, works at 1024 px. Layout: sidebar 248 px (logo, grouped nav with badges, user card) + top bar (page title, global search on front desk, user menu) + content max-width 1200 px with 24 px padding.
- Pages: `PageHeader` (breadcrumbs, title, one-line description, actions right) → toolbar (search, chips) → `DataTable` (sortable headers, 25 rows, sticky header, row click opens detail) or forms in `FormGrid` sections (2 columns ≥ 1024 px).
- Modals for create/edit (max 720 px), confirm dialogs for destructive actions; toasts bottom-right (4 s).
- "View only" pages show an `IconEye` + "View only" pill in the header and no action buttons.

## 3. Component states (all interactive components)

default · pressed (opacity .85 / scale .98 in 120 ms; panels: hover tint `bgSunken`) · focused (2 px `focus` ring) · disabled (`textMuted`, 0.5 opacity fill, no press) · loading (spinner inside, **same width**, label kept for screen readers) · error (input border `error`, helper text below in reserved slot) · selected (chips: `bgBrandSoft` + `textBrand`).

## 4. Data states (every data screen)

| State | Pattern |
|---|---|
| Loading | Skeleton rows/cards matching the final layout; never a full-screen spinner |
| Empty | Icon (Tabler, 48) + one-line title + helper + one action where it makes sense (e.g. "No QR payments yet · Pay by QR") |
| Error | "Something went wrong" + plain reason + Retry; keeps last data if present |
| Offline | Banner "You're offline. Showing last saved data." + Retry; actions that need the network are disabled |
| Payment failure / pending | Full-screen result P-08 / P-09 |

## 5. Content style

- Sentence case everywhere. Buttons = verb + object ("Pay online", "Submit for verification", "Mark attendance").
- Money `₹1,29,999` (Indian grouping, no decimals unless paise exist); dates `12 Mar 2026`; times `10:30 am`; relative time under 24 h ("2 hours ago").
- Names: "Ms Maninder Kaur" (from settings `ownerName`), therapists "Ms/Mr First Last".
- Errors in plain words from the API `message`; never raw codes.
- All strings in `src/i18n/en.js` (English only, LD-12).

## 6. Accessibility

Contrast AA; touch targets ≥ 44; labels on icon-only buttons; status never by colour alone (badge text always present); dynamic type up to 120% without truncating amounts; screen-reader order follows visual order.

## 7. Platform conventions

Android: hardware back works everywhere, edge-to-edge on, ripple on press, test 3-button and gesture nav at 360 dp. iOS: swipe-back on stack screens, large title not used (solid app bar instead), test on a notched iPhone and on an SE-size screen.

## 8. Key screen patterns (match prototype)

| Screen | Pattern |
|---|---|
| P-04 Home | Amount-due hero card (display price, due date, Pay now) → month hours ring/bar → Today's sessions rows → Quick actions → New on Learn horizontal row |
| P-05 Fees | Plan summary → open fee rows with status badge → QR payments (2) → recent receipts → sticky footer with two buttons side by side: Pay by QR (outline) · Pay online (primary) |
| P-24 Pay by QR | Card: payee, QR 196 px, amount, copyable UPI ID pill → note → upload tile (dashed, 72 high) → UTR, amount, date inputs → sticky "Submit for verification" |
| T-14 Today | Check-in card (status + one button) → session rows with time, child, therapy, room and red alert line `IconAlertTriangle` + condition |
| FD-03 Enquiries | DataTable with status + questionnaire badge, row actions Book / Mark as…; "New enquiry" modal with child & parent section and owner appointment section (book now / follow up later) |
| FD-09 Scheduling | Weekday segmented control → therapist cards grid (slots, booked hours, free time) → Schedule modal with live clash warning (`warningBg`) or "slot is free" note |
| A-18 QR verification | DataTable (pending default) → check modal: screenshot left, facts right, Verify (primary) / Reject (danger, reason required) |
| A-04 Add student | 8 numbered FormGrid sections: child · issues (chips) · father · mother · app login · declaration · therapies · fee plan |

## 9. Governance checklist (self-check before marking a screen done)

- [ ] All values from `src/theme/`; no colours, sizes, radii or durations in screen files
- [ ] Loading, empty, error, offline states implemented
- [ ] Every AC for the screen's stories passes (PRD §9)
- [ ] Native-feel gate (apps): tabs, solid app bar, press feedback, sheets not alerts, sticky CTA, back on Android/iOS, no scrollbars
- [ ] Last input focused on 360 dp Android: field and CTA visible
- [ ] Nothing under system bars, no double gap under header
- [ ] Amounts/dates formatted (₹ Indian grouping, 12 Mar 2026)
- [ ] Icons are Tabler, stroke 1.75, sizes from §1.4

## 10. Library map (only these)

| Need | Apps (RN) | Web |
|---|---|---|
| Navigation | `@react-navigation/native` + native-stack + bottom-tabs + drawer | `react-router-dom` 6 |
| State/data | `@reduxjs/toolkit` + RTK Query | same |
| Safe area / keyboard | `react-native-safe-area-context`, `react-native-keyboard-controller` | — |
| Animation / gestures | `react-native-reanimated`, `react-native-gesture-handler` | CSS transitions |
| Sheets | `@gorhom/bottom-sheet` | own `Modal` |
| Lists | `@shopify/flash-list` | own `DataTable` |
| Icons | `@tabler/icons-react-native` + `react-native-svg` | `@tabler/icons-react` |
| QR | `react-native-qrcode-svg` | `qrcode` |
| Images / files | `react-native-image-picker`, `react-native-document-picker` | `<input type=file>` |
| Video | `react-native-youtube-iframe` + `react-native-webview` | — |
| PDF view | `react-native-pdf` (or share via `react-native-share`) | browser |
| Push | `@react-native-firebase/app`, `/messaging` | — |
| Payments | `react-native-razorpay` (D2) | — |
| Haptics | `react-native-haptic-feedback` | — |
| Storage | `react-native-keychain` (tokens), `@react-native-async-storage/async-storage` (non-secret) | memory + httpOnly not used; tokens in memory + localStorage refresh token (panel) |
| Styling (web) | — | CSS Modules reading CSS variables generated from theme tokens |
