# 003: Eliminate Analytics Per-Frame Reactive Renders, POS Lookup Storms & Fetch Races

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `performance`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
High-traffic admin screens suffer unnecessary CPU/GPU frame drops and stale network overwrites:
1. `AdminAnalyticsTab.animateKpiCounters()` mutates a Vue `reactive()` object 6 times per `requestAnimationFrame` tick over `0.72s`, triggering repeated main-thread VDOM reconciliation across a 3,450-line chart/table component, while 12 resting `will-change` rules and `backdrop-filter: blur(24px)` tax mobile GPUs.
2. `AdminView.getProductAvailableStock()` performs two linear `.find()` scans 4 times per product row inside POS `v-for` loops; `filteredNewOrderCustomers` re-sorts all customers undebounced on every keystroke; `products`/`orders`/`customers` use deep `ref([])` instead of `shallowRef([])`; 5+ search/scan timers leak on unmount; and admin fetchers lack `AbortController` guards against rapid shop/period switching.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `frontend/src/components/AdminAnalyticsTab.vue:1218-1258`
```js
    const animatedKpi = reactive({
      totalRevenue: 0,
      totalPaid: 0,
      totalRemaining: 0,
      orderCount: 0,
      avgOrderValue: 0,
      activeCustomers: 0
    });

    const animateKpiCounters = () => {
      const kpi = props.analyticsData.kpi || {};
      const prefersReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        animatedKpi.totalRevenue = Number(kpi.totalRevenue) || 0;
        ...
        return;
      }
      gsap.to(animatedKpi, {
        totalRevenue: Number(kpi.totalRevenue) || 0,
        totalPaid: Number(kpi.totalPaid) || 0,
        totalRemaining: Number(kpi.totalRemaining) || 0,
        orderCount: Number(kpi.orderCount) || 0,
        avgOrderValue: Number(kpi.avgOrderValue) || 0,
        activeCustomers: Number(kpi.activeCustomers) || 0,
        duration: 0.72,
        ease: 'expo.out',
        overwrite: true,
        onUpdate: () => {
          animatedKpi.totalRevenue = Math.round(animatedKpi.totalRevenue);
          animatedKpi.totalPaid = Math.round(animatedKpi.totalPaid);
          animatedKpi.totalRemaining = Math.round(animatedKpi.totalRemaining);
          animatedKpi.orderCount = Math.round(animatedKpi.orderCount);
          animatedKpi.avgOrderValue = Math.round(animatedKpi.avgOrderValue);
          animatedKpi.activeCustomers = Math.round(animatedKpi.activeCustomers);
        }
      });
    };
```

### `frontend/src/components/Toast.vue:160-171`
```css
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(24px) saturate(190%);
  -webkit-backdrop-filter: blur(24px) saturate(190%);
  border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow:
    0 10px 30px -5px rgba(15, 23, 42, 0.16),
    0 4px 12px -2px rgba(15, 23, 42, 0.08),
    0 0 0 1px rgba(255, 255, 255, 0.8) inset;

  will-change: transform, opacity;
  transition: box-shadow 0.2s ease;
```

### `frontend/src/views/AdminView.vue:5846-5850, 7540-7546, 11188-11196`
```js
    const products = ref([]);
    const categories = ref([]);
    const tags = ref([]);
    const orders = ref([]);
    const customers = ref([]);
```
```js
    const getProductAvailableStock = (productId) => {
      if (activeShop.value !== 'shop2' || !productId) return null;
      const prod = products.value.find(p => String(p._id) === String(productId));
      if (!prod || !prod.inventoryLink?.recordId) return null;
      const inv = inventoryItems.value.find(i => i.id === prod.inventoryLink.recordId);
      return inv ? inv.available_qty : null;
    };
```
```js
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleGlobalKeydown);
      document.removeEventListener('click', closeAllDatePickers);
      if (isAdminScrollLocked) {
        unlockBodyScroll(false);
        isAdminScrollLocked = false;
      }
    });
```

## Repo Conventions to Match
- Keep GSAP animations off Vue reactive state (tween plain objects and mutate DOM refs directly, or isolate counters in a tiny leaf component).
- Keep `backdrop-filter: blur(...)` under `20px` (`12px–16px` target) and reserve `will-change` strictly for active motion transitions rather than resting table rows/cards.
- Always treat `shallowRef` arrays as immutable on updates (`orders.value = [...nextOrders]` rather than mutating `.push` without `triggerRef`).

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `frontend/src/components/AdminAnalyticsTab.vue`
  - `frontend/src/components/Toast.vue`
  - `frontend/src/components/BottomCartBar.vue`
  - `frontend/src/components/BottomNav.vue`
  - `frontend/src/components/ProductCard.vue`
  - `frontend/src/style.css`
  - `frontend/src/views/ShopView.vue`
  - `frontend/src/views/AdminView.vue`
- **Out of scope (do NOT touch):**
  - Moving `gsap` out of `BottomCartBar` (Plan `004`), removing `mode="out-in"` / `transition: all` (Plan `005`), server pagination / `loadAllData()` architecture, or raw hex CSS migration.

## Step-by-Step Implementation

1. **Remove per-frame reactive tweening & resting `will-change` sprawl** in `frontend/src/components/AdminAnalyticsTab.vue`:
   - Replace `gsap.to(animatedKpi, ...)` (`lines 1218-1258`) with a plain non-reactive object `const kpiTween = { totalRevenue: 0, totalPaid: 0, totalRemaining: 0, orderCount: 0, avgOrderValue: 0, activeCustomers: 0 };` and template refs (`ref="kpiRevenueEl"`, etc.) updated directly via `el.textContent = format...(...)` inside `onUpdate` (keeping the `prefersReduced` fast path updating text immediately and killing active tweens on `onBeforeUnmount`).
   - Remove resting `will-change` rules on static cards, table rows, SVG dots, and bar fills at lines `1664, 1812, 1823, 1836, 1893, 1985, 2023, 2074, 2578, 2705, 3082, 3323`.
   - **Verify:** Open `AdminAnalyticsTab.vue` template & script to confirm all 6 KPI elements have refs and render initial formatted values cleanly.

2. **Cap `backdrop-filter: blur()` below `20px` & clean static card `will-change`:**
   - Reduce `blur(24px)` / `blur(20px)` to `blur(14px)` in:
     - `frontend/src/components/Toast.vue:161-162`
     - `frontend/src/components/BottomCartBar.vue:138-139`
     - `frontend/src/components/BottomNav.vue:155-156`
     - `frontend/src/style.css:230-231` (`.glass-panel`)
     - `frontend/src/views/ShopView.vue:1257-1258`
   - Remove resting `will-change` from static catalog card images in `frontend/src/components/ProductCard.vue:626, 645`.
   - **Verify:** Search `frontend/src` for `blur(24px)` and confirm `0` occurrences remain.

3. **Eliminate O(N × (P + I)) POS lookups, add debouncing & `shallowRef`, clear timers, and add `AbortController`** in `frontend/src/views/AdminView.vue`:
   - Build `computed(() => new Map(...))` maps for `productStockMap` (joining `products` + `inventoryItems` once per change) and `tagDetailsMap` (replacing `getTagDetails` linear `.find()`), and rewrite `getProductAvailableStock(productId)` as an O(1) `.get(String(productId))` lookup.
   - Cap POS product autocomplete results (`filteredNewOrderProducts.slice(0, 12)`) and add a 150ms debounced ref (`debouncedNewOrderCustomerSearch`) backing `filteredNewOrderCustomers`.
   - Convert `products`, `orders`, and `customers` (`lines 5846-5850`) from `ref([])` to `shallowRef([])` (import `shallowRef` from `'vue'`). Audit every `.push(`/`.splice(` mutation on those three refs in `AdminView.vue` and convert to immutable reassignment (`orders.value = [created, ...orders.value]`) or call `triggerRef(...)`.
   - Clear `productSearchTimer`, `orderSearchTimer`, `customerSearchTimer`, `newOrderProductSearchTimer`, `newOrderCustomerSearchTimer`, and `scanTimeout` inside `onUnmounted` (`lines 11188-11196`).
   - Add a `Map<string, AbortController>` (`inflightRequests`) in `AdminView.vue` so `fetchOrders`, `fetchCustomers`, `fetchAnalytics`, `fetchProducts`, and `fetchInventoryItems` abort any prior in-flight request for the same key before starting and on `onUnmounted`, ignoring `err.name === 'AbortError'`.
   - **Verify:** Confirm `shallowRef` mutations trigger updates cleanly and `AbortError` never flashes a danger toast on rapid shop switching.

## Test Plan
- **Automated:** Run `npm run ux:audit` and `npm run build`.
- **Unit tests:** Add lookup-map & `AbortController` cancellation tests if `vitest` is available.

## Machine-Checkable Done Criteria
- `npm run ux:audit` → exits `0` (`Warnings: 0`, `Errors: 0`).
- `npm run build` → exits `0`.
- Search `frontend/src` for `blur(24px)` → `0` matches.

## Feel Check (Verification in Browser DevTools)
- Open Analytics tab and trigger a date-range refresh while recording in DevTools Performance: confirm KPI numbers count smoothly over `0.72s` with zero repeated VDOM re-renders of the chart/table subtree, and no GPU layer thrashing across table rows.
- Open POS New Order modal with 200+ products/customers and type rapidly: confirm zero input lag and dropdown caps at 12 matching suggestions.
- Toggle Shop 1 ↔ Shop 2 rapidly twice: confirm superseded network requests show `(canceled)` in DevTools Network and final UI always matches the last selected shop.
- Toggle `prefers-reduced-motion: reduce`: confirm KPI counters snap directly to final values without tweening.

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- Any inline mutation on `products.value`, `orders.value`, or `customers.value` modifies a nested item property directly in `v-model` without replacing the array (e.g. inline order status toggles — check all writes to `.value` before switching to `shallowRef`, or call `triggerRef`).
- `AdminView.adminFetch` signature does not forward `options.signal` to `fetch()` (inspect `adminFetch` definition first).

## Maintenance Note
- **Future interactions:** Converting `products`, `orders`, and `customers` to `shallowRef` prepares cleanly for moving them into domain Pinia stores (Direction Option 3).
- **Watch in review:** Confirm `kpiTween` cleanup kills active GSAP tweens on `onBeforeUnmount` so navigating away mid-count never writes to detached refs.
