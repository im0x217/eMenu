# e-Menu Company Management System — Improvement Plans Index

- **Audited Commit:** `91a11d1`
- **Effort Level / Mode:** `standard` (UI Craft, Management UX, Motion & Performance, UI Resilience, Mobile Web, and Backend Hotpaths)
- **Last Updated:** `2026-12-06`
- **Not Audited:** Live throttled Playwright CLS video runs (`scripts/shifts.cjs`), real-device iOS/Android GPU traces (recommended post-fix verification), PocketBase internals, and deep customer checkout flows beyond shared CSS/motion/mobile shells.

## Recommended Execution Order & Dependencies

Plans `001`–`006` cover the top 9 vetted high-impact / low-risk findings and have **no blocking inter-dependencies**—they can be executed sequentially in priority order below or in parallel across isolated worktrees:

1. [`001-admin-critical-bugs-and-safety.md`](001-admin-critical-bugs-and-safety.md) *(Correctness & Safety: Edit User wipe, danger-dialog focus, unchecked backup download, Production negative-profit clamp & concurrent empty/skeleton render, Inventory error state)*
2. [`002-backend-indexes-and-catalog-hotpath.md`](002-backend-indexes-and-catalog-hotpath.md) *(Backend Perf: missing MongoDB indexes + synchronous `console.log` / async wrapper on catalog endpoints; prerequisite for Wave 2 pagination)*
3. [`003-analytics-and-pos-runtime-perf.md`](003-analytics-and-pos-runtime-perf.md) *(Runtime Perf: Analytics non-reactive GSAP tween, resting `will-change` & `blur(24px)`, POS O(1) lookup maps, `shallowRef`, timer cleanup & `AbortController`)*
4. [`004-bundle-splitting-and-font-cls.md`](004-bundle-splitting-and-font-cls.md) *(Load & CLS Perf: drop eager `gsap` from `BottomCartBar`, lazy-load `jsbarcode` & `cropperjs`, move Cairo font from CSS `@import` to `index.html` with `preconnect` + metric fallback)*
5. [`005-keyboard-tab-motion-and-transitions.md`](005-keyboard-tab-motion-and-transitions.md) *(Motion Craft: canonical motion tokens in `tokens.json`, instant Command Palette & Shortcuts, remove `mode="out-in"` tab lag, replace `ease-in` exits & 45 `transition: all` rules)*
6. [`006-mobile-viewport-selection-and-reduced-motion.md`](006-mobile-viewport-selection-and-reduced-motion.md) *(Mobile & A11y: remove viewport zoom lock, `@media (pointer: coarse)` 16px input guard, scope `user-select: none` off body text, fix reduced-motion CSS + `sheetGesture.js`)*

## Plans Status Table

| # | Plan | Category | Impact | Effort | Risk | Depends On | Status | Issue |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 001 | [001-admin-critical-bugs-and-safety.md](001-admin-critical-bugs-and-safety.md) | correctness | High | S | Low | — | `DONE` | — |
| 002 | [002-backend-indexes-and-catalog-hotpath.md](002-backend-indexes-and-catalog-hotpath.md) | performance | High | S | Low | — | `DONE` | — |
| 003 | [003-analytics-and-pos-runtime-perf.md](003-analytics-and-pos-runtime-perf.md) | performance | High | S | Low | — | `DONE` | — |
| 004 | [004-bundle-splitting-and-font-cls.md](004-bundle-splitting-and-font-cls.md) | performance | High | S | Low | — | `DONE` | — |
| 005 | [005-keyboard-tab-motion-and-transitions.md](005-keyboard-tab-motion-and-transitions.md) | performance | High | S | Low | — | `DONE` | — |
| 006 | [006-mobile-viewport-selection-and-reduced-motion.md](006-mobile-viewport-selection-and-reduced-motion.md) | correctness | High | S | Low | — | `DONE` | — |

## Wave 2 Backlog (Ready to Plan When Requested — Audit Findings #10–#18)
- **#10:** Denormalized `effectiveDate` MongoDB queries + server-side pagination + replacing the 9–12 request `loadAllData()` boot waterfall (`depends on 002`).
- **#11:** Conditional `v-if="!isMobileScreen"` rendering (killing dual desktop+mobile DOM across Admin tabs) + transaction/inventory pagination & search debounce.
- **#12:** Shortcut modal isolation (`anyModalOpen` covering `AdminEmployeesTab`/`InventoryTab`), `Ctrl+K` binding, unified `accessibleTabs`, `/` search focus across all tabs, and real scroll-container locking in `modalA11y.js`.
- **#13:** Gating 225+ `:hover` rules behind `@media (hover: hover) and (pointer: fine)` + `dvh` heights, `env(safe-area-inset-bottom)` footers, and `overscroll-behavior: contain` on sheets/modals.
- **#14:** `break-ui` text/badge/table overflow containment + async submit button width stability (`inline-grid` stacking) + safe Unicode initial badges (`Array.from(...)[0]`).
- **#15:** Compositor-only `scaleX` analytics bars, `@starting-style`/transition-based overlays, and `Toast.vue` swipe velocity + settle transition (`depends on 005`).
- **#16:** Shared `formatters.js` (unified currency/decimal formatting, `Intl.PluralRules` Arabic duals without `"2 طلبان"`, 7-day absolute date cutoff, clean Arabic-only headings).
- **#17:** Single unscoped `admin-tabs-shared.css` import, consolidating 9 inline datepickers into `RtlDatePicker.vue`, and bounding `analyticsServerCache` + SW `emenu-images-cache-v1`.
- **#18:** Dirty-form modal guards (`useDirtyModalGuard`), domain-grouped Admin sidebar + top header utility bar, and `:active` press feedback on bespoke controls.

## Direction Options (Separate from Bugs/Debt)
1. **Unified Cross-Shop Executive P&L & Cash-Flow Summary (`shop=all`)** — Combine Shop 1 + Shop 2 revenue, `makingCost`, payroll, and combined customer AR aging into one owner-level P&L view.
2. **Real-Time POS Order Push (Express SSE) + Header Action-Required Bell** — Surface unprinted orders, low stock, and expiring health certificates (`<= 14` days) live in `.main-header`.
3. **Domain Pinia Admin Stores (`useAdminOrdersStore`, `useAdminCatalogStore`, `useAdminCustomersStore`)** — Extract the remaining inline Orders/POS, Products, and Customers tabs out of `AdminView.vue` (`860 KB`) alongside server pagination (#10).
4. **Persisted Staff Audit Trail (`audit_logs` with 90-day TTL)** — Record high-risk staff mutations (`order_manager` vs `admin`) reusing `req.staffUser`, `requestIdMiddleware`, and MongoDB TTL patterns.

## Considered and Rejected
| Finding / Claim | Cited Location | Reason Rejected | Date |
| :--- | :--- | :--- | :--- |
| React / Tailwind / shadcn migration | Global `applying-brand-identity` vs `frontend/` | Settled by ADR `0003`: e-Menu stays on Vue 3 + Vite + W3C DTCG CSS tokens | 2026-12-06 |
| Raw hex color debt (`AdminView.vue`, tabs) | `docs/adr/0003-vue-dtcg-design-system.md` | Already tracked as incremental Waves 2–4 in ADR `0003` | 2026-12-06 |
| Centered modals using `transform-origin: center` | `frontend/src/style.css` | Exempt per `improve-animations` `audit.md` §3 (only trigger-anchored popovers/dropdowns scale from trigger) | 2026-12-06 |
