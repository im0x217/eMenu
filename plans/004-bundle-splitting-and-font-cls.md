# 004: Lazy-Load Heavy Vendor Chunks (`gsap`, `jsbarcode`, `cropperjs`) & Fix Google Fonts CLS

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `performance`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
1. `App.vue` eagerly imports `BottomCartBar.vue`, which imports the entire `gsap` library (`69.6 KB` `vendor-gsap`) just for a single `0.42s` price odometer tween. That forces Vite to emit `<link rel="modulepreload" href="/app/assets/vendor-gsap-*.js">` into `public/app/index.html`, forcing even `/admin` and initial storefront loads to download and parse GSAP upfront.
2. `AdminView.vue` and `AdminEmployeesTab.vue` eagerly import `jsbarcode` (`64.2 KB`), and `AdminCarouselTab.vue` eagerly imports `cropperjs` (`41.4 KB` + CSS), even though those libraries are only needed when printing a receipt/voucher or opening the image cropper modal.
3. `frontend/src/style.css:2` loads 7 static Cairo font weights via a render-blocking CSS `@import`, while `frontend/index.html` lacks `preconnect` hints and a metric-adjusted `@font-face` fallback—serializing font discovery and triggering full-page CLS when Cairo swaps in.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `frontend/src/components/BottomCartBar.vue:1-45`
```js
import { computed, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useCartStore } from '../stores/cart';
import { triggerHaptic } from '../utils/haptics';
import { gsap } from 'gsap';
...
const tweenedPriceObj = { val: Number(cartStore.cartTotal) || 0 };
const animatedPrice = ref(Number(cartStore.cartTotal) || 0);

watch(totalPrice, (newVal) => {
  const target = Number(newVal) || 0;
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    animatedPrice.value = target;
    return;
  }
  gsap.to(tweenedPriceObj, {
    val: target,
    duration: 0.42,
    ease: 'power2.out',
    overwrite: true,
    onUpdate: () => {
```

### `frontend/src/views/AdminView.vue:5443` & `frontend/src/components/AdminEmployeesTab.vue:1695`
```js
import JsBarcode from 'jsbarcode';
```

### `frontend/src/components/AdminCarouselTab.vue:176-177`
```js
import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';
```

### `frontend/src/style.css:1-8` & `frontend/index.html:3-15`
```css
/* Main Design System */
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap');
@import './tokens/tokens.css';

:root {
  font-family: 'Cairo', sans-serif;
```
```html
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <meta name="theme-color" content="#f7f3ec" />
    ...
    <link rel="manifest" href="/manifest.json" />
```

## Repo Conventions to Match
- Vite `manualChunks` in `frontend/vite.config.js:14-21` already splits `cropperjs`, `jsbarcode`, and `gsap` into separate chunks—they just need dynamic `import(...)` (or removal from root eagerly-mounted components) to become genuinely on-demand.
- Keep `'Cairo'` as the primary Arabic font (`tokens.json`) and preserve `onUnmounted` cleanup for any rAF loop.

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `frontend/src/components/BottomCartBar.vue`
  - `frontend/src/views/AdminView.vue` (lines `5443` and print call sites using `JsBarcode`)
  - `frontend/src/components/AdminEmployeesTab.vue` (lines `1695` and voucher print call site using `JsBarcode`)
  - `frontend/src/components/AdminCarouselTab.vue` (lines `176-177` and cropper open/init call site)
  - `frontend/src/style.css` (`@import` removal + `Cairo Fallback` `@font-face`)
  - `frontend/index.html` (`preconnect` + Google Fonts `<link rel="stylesheet">`)
  - `public/app/*` (regenerated via `npm run build`)
- **Out of scope (do NOT touch):**
  - `frontend/index.html:5` viewport meta tag (owned by Plan `006`), `frontend/vite.config.js` chunk names, `public/sw.js`, or backend files.

## Step-by-Step Implementation

1. **Remove eager `gsap` import from `BottomCartBar.vue`** (`frontend/src/components/BottomCartBar.vue:6-45`):
   - Delete `import { gsap } from 'gsap';`.
   - Replace `gsap.to(tweenedPriceObj, ...)` with a tiny `requestAnimationFrame` ease-out helper (`1 - Math.pow(1 - t, 3)` over `420ms`), storing `rafId` and cancelling it in `onUnmounted`.
   - **Verify:** `npm run build` exits `0` and `public/app/index.html` no longer contains `vendor-gsap` in `<link rel="modulepreload">`.

2. **Lazy-load `JsBarcode` on print** in `frontend/src/views/AdminView.vue` and `frontend/src/components/AdminEmployeesTab.vue`:
   - Remove top-level `import JsBarcode from 'jsbarcode';` from both files.
   - Inside the receipt/barcode print helper functions (`AdminView.vue:8196` area, `AdminEmployeesTab.vue:2577` area—verify exact enclosing functions before editing), load via `const { default: JsBarcode } = await import('jsbarcode');` and ensure the enclosing print handler `await`s it.
   - **Verify:** Search `frontend/src` for static `from 'jsbarcode'` → `0` matches.

3. **Lazy-load `cropperjs` on modal open** in `frontend/src/components/AdminCarouselTab.vue`:
   - Remove lines `176-177` (`import Cropper from 'cropperjs'; import 'cropperjs/dist/cropper.css';`).
   - Where `new Cropper(...)` is instantiated (when opening/initializing the cropper modal), load via:
     `const [{ default: Cropper }] = await Promise.all([import('cropperjs'), import('cropperjs/dist/cropper.css')]);`
   - **Verify:** Search `frontend/src` for static `from 'cropperjs'` → `0` matches.

4. **Eliminate render-blocking CSS `@import` and add metric-matched Cairo fallback:**
   - Remove `@import url('https://fonts.googleapis.com/...');` from `frontend/src/style.css:2`.
   - Add `preconnect` hints and stylesheet `<link>` in `frontend/index.html` before `<link rel="manifest">`:
     ```html
     <link rel="preconnect" href="https://fonts.googleapis.com" />
     <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
     <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap" />
     ```
     *(First verify if any CSS in `frontend/src` uses `font-weight: 300` or `900`; if so, retain those weights in the URL query.)*
   - In `frontend/src/style.css` above `:root`, declare:
     ```css
     @font-face {
       font-family: 'Cairo Fallback';
       src: local('Segoe UI'), local('Arial'), local('Tahoma');
       size-adjust: 100%;
       ascent-override: 112%;
       descent-override: 42%;
       line-gap-override: 0%;
     }
     ```
     And update `font-family` in `style.css:6, 22` to `'Cairo', 'Cairo Fallback', sans-serif`.
   - **Verify:** `npm run build && npm run ux:audit` exits `0`.

## Test Plan
- Build production assets with `npm run build` and inspect `public/app/index.html` + `public/app/assets/` chunk graph.
- Run `npm run ux:audit` and verify `0` errors / `0` warnings.

## Machine-Checkable Done Criteria
- `npm run build` → exits `0`.
- `npm run ux:audit` → exits `0` (`Warnings: 0`, `Errors: 0`).
- `public/app/index.html` → contains `rel="preconnect"` for `fonts.googleapis.com` and `fonts.gstatic.com`, and does **not** preload `vendor-gsap`.
- Static imports of `'jsbarcode'` and `'cropperjs'` in `frontend/src` → `0` matches.

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- Any `JsBarcode` call site inside `AdminView.vue` or `AdminEmployeesTab.vue` is invoked synchronously inside a non-async callback (e.g., `window.print()` timing) where awaiting dynamic import would break popup/print timing—check call sites first before converting.
- Static CSS audit reveals `font-weight: 300` or `900` is actively used on headings/badges (retain `300`/`900` in the `<link>` query if used).

## Maintenance Note
- **Future interactions:** When `AdminView.vue` order/print logic moves into its own store/module, keep `import('jsbarcode')` co-located with the print utility so customer storefront chunks never pull barcode generation code.
- **Watch in review:** Ensure `BottomCartBar.vue`'s rAF odometer still cancels gracefully when navigating directly to `/cart` mid-tween.
