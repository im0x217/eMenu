# 006: Remove Viewport Zoom Lock, Scope `user-select: none` & Fix `prefers-reduced-motion`

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `correctness`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
Three global CSS/HTML and gesture rules currently hurt accessibility, daily operator productivity, and reduced-motion compliance:
1. `frontend/index.html:5` ships `maximum-scale=1.0, user-scalable=no`, disabling pinch-to-zoom (WCAG 1.4.4 violation) and omitting `interactive-widget=resizes-content` needed for Android Chrome keyboards to resize `100dvh` sheets; meanwhile the `16px` input auto-zoom guard only activates under `max-width: 768px`, leaving touch tablets and landscape phones (`> 768px`) vulnerable to Safari zoom.
2. `frontend/src/style.css:176-179` applies `user-select: none` globally to `html, body`, blocking staff and customers from selecting/copying order numbers, phone numbers, delivery addresses, transaction reasons, and error messages.
3. `frontend/src/style.css` defines a duplicate nuclear `0.01ms !important` reduced-motion block (`1136-1145`) that overrides the intentional gentle-fade block right above it (`1118-1124`), while `frontend/src/utils/sheetGesture.js:186-265` runs full GSAP `y` slides and `back.out(1.2)` bounces without checking `prefers-reduced-motion`.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `frontend/index.html:5`
```html
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
```

### `frontend/src/style.css:137-143, 167-198, 1118-1145`
```css
  /* Universal iOS Safari Form Control Guard: prevent unwanted page zoom */
  input:not([type="checkbox"]):not([type="radio"]),
  select,
  textarea {
    font-size: 16px !important;
  }
}
```
```css
html, body {
  overflow: hidden;
  max-width: 100%;
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  position: relative;
  overscroll-behavior: none; /* Prevents viewport rubber-banding natively on iOS and Android */
  cursor: default; /* Prevents I-beam text cursor on static components */
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none; /* Disables accidental selection highlights */
}
```
```css
@media (prefers-reduced-motion: reduce) {
  .modal-spring-fade-enter-active,
  .modal-spring-fade-leave-active,
  .zoom-fade-enter-active,
  .zoom-fade-leave-active {
    animation-duration: 0.12s !important;
  }
  .modal-spring-fade-enter-active > div,
  .modal-spring-fade-leave-active > div,
  .zoom-fade-enter-active .zoom-content,
  .zoom-fade-leave-active .zoom-content {
    animation: none !important;
  }
}

/* ==========================================================================
   ACCESSIBILITY: PREFERS-REDUCED-MOTION
   ========================================================================== */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### `frontend/src/utils/sheetGesture.js:186-237`
```js
    if (shouldDismiss) {
      triggerHaptic('light');
      ...
      if (overlay) {
        gsap.to(overlay, {
          opacity: 0,
          duration: duration,
          ease: 'power1.out'
        });
      }

      gsap.to(sheetEl, {
        y: '105%',
        duration: duration,
        ease: 'power1.out',
        onComplete: () => {
          sheetEl.classList.add('sheet-gesture-dismissing');
          if (overlay) {
            overlay.classList.add('sheet-gesture-dismissing');
          }
          onDismiss?.();
        }
      });
    } else {
      ...
      gsap.to(sheetEl, {
        y: 0,
        duration: 0.32,
        ease: hasUpwardMomentum ? 'back.out(1.2)' : 'power3.out',
        onComplete: () => {
          sheetEl.style.transform = '';
        }
      });
    }
```

## Repo Conventions to Match
- `frontend/src/utils/viewTransition.js` already uses `window.matchMedia('(prefers-reduced-motion: reduce)').matches` for JS motion gating.
- Per `improve-animations` & `polishing-mobile-web`, reduced motion means fewer/gentler transitions (keeping `120–150ms` opacity/color fades while dropping positional slides and bounces), and `user-select: none` belongs exclusively on interactive controls (`button`, tabs, grab handles), never on `body` text.

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `frontend/index.html` (line `5`)
  - `frontend/src/style.css` (viewport/pointer-coarse input guard, `user-select` scoping, reduced-motion cleanup)
  - `frontend/src/utils/sheetGesture.js` (reduced-motion check on dismiss/settle/cancel tweens)
- **Out of scope (do NOT touch):**
  - `style.css` Google Fonts `@import` (Plan `004`), `viewTransition.js`, `AdminView.vue` / `InventoryTab.vue` `:hover` gating (Wave 2), or backend files.

## Step-by-Step Implementation

1. **Restore pinch-zoom and keyboard resizing** in `frontend/index.html:5`:
   - Change line `5` to:
     `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />`
   - **Verify:** Inspect `frontend/index.html:5` to confirm `maximum-scale` and `user-scalable=no` are removed.

2. **Enforce `16px` mobile input guard on `(pointer: coarse)`** in `frontend/src/style.css`:
   - Add a `@media (pointer: coarse)` rule (in addition to `max-width: 768px`) enforcing `font-size: 16px !important;` on `input:not([type="checkbox"]):not([type="radio"]), select, textarea`.
   - **Verify:** Touch tablets (`> 768px`) and landscape phones match `@media (pointer: coarse)` and keep form inputs `>= 16px`.

3. **Scope `user-select: none` to interactive controls only** in `frontend/src/style.css:167-198`:
   - Remove `-webkit-user-select: none`, `-moz-user-select: none`, `-ms-user-select: none`, and `user-select: none` from `html, body`.
   - Remove the narrow `.fav-card-name, .admin-table td.text-bold` exception (`lines 191-198`) that is no longer needed once body text is selectable.
   - Add a dedicated rule for interactive UI chrome:
     ```css
     button,
     [role="button"],
     .nav-tab-btn,
     .floating-cart-bar,
     .sheet-grab-handle,
     .product-tag-chip,
     .cat-btn,
     .subcat-btn,
     .sidebar-nav-btn {
       -webkit-user-select: none;
       user-select: none;
       -webkit-touch-callout: none;
     }
     ```
   - **Verify:** Order IDs, phone numbers, addresses, and transaction notes are selectable across storefront & admin views while buttons/tabs do not trigger text-selection highlights on tap/long-press.

4. **Fix conflicting `prefers-reduced-motion` blocks** in `frontend/src/style.css:608-619, 1118-1145`:
   - Inspect lines `608-619` first, then remove the duplicate nuclear `*, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }` block(s) while keeping `scroll-behavior: auto !important;` and keeping lines `1118-1124`'s `0.12s` gentle opacity fade on modals (and dropping `transform` animations rather than wiping out subtle opacity/color state transitions).
   - **Verify:** `npm run ux:audit && npm run build` exits `0`.

5. **Respect `prefers-reduced-motion` in `frontend/src/utils/sheetGesture.js`:**
   - Add `const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;`
   - In `shouldDismiss` (`line 186`), `else` settle (`line 216`), and `handlePointerCancel` (`line 240`): when `prefersReducedMotion()` is `true`, fade overlay opacity in `0.12s` and invoke `onDismiss?.()` immediately (or snap `y: 0` with `duration: 0` and no `back.out(1.2)` bounce).
   - **Verify:** Dragging and releasing a sheet under `prefers-reduced-motion: reduce` produces zero bounce or slide animation.

## Test Plan
- Run `npm run ux:audit` and `npm run build`.

## Machine-Checkable Done Criteria
- `npm run ux:audit` → exits `0` (`Warnings: 0`, `Errors: 0`).
- `npm run build` → exits `0`.
- `frontend/index.html:5` contains neither `maximum-scale=1.0` nor `user-scalable=no`.
- Search `frontend/src/style.css` for `0\.01ms` → `0` matches.

## Feel Check (Verification in Browser DevTools & Mobile Device)
- Enable `prefers-reduced-motion: reduce` in DevTools Rendering panel: open/close a modal and swipe a bottom sheet—confirm modals keep a brief `0.12s` opacity fade while slides, bounces, and `back.out(1.2)` settles are completely eliminated.
- Select and copy an order ID, phone number, and transaction reason in Admin Orders / Employees: confirm text highlights and copies cleanly while long-pressing buttons does not trigger selection callouts.
- Test on a real iOS/Android phone or tablet: confirm pinch-to-zoom works and focusing any input does not auto-zoom the page.

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- `frontend/src/style.css:608-619` contains component-specific rules mixed with the nuclear wildcard (read lines `600-630` before editing so no unrelated styles are dropped).
- `sheetGesture.js` `.sheet-gesture-dismissing` class depends on a non-zero GSAP `onComplete` tick to coordinate with Vue `<Transition>` leave (test closing both via gesture and via backdrop click after adding the reduced-motion branch).

## Maintenance Note
- **Future interactions:** Wave 2 (`AdminView`, `InventoryTab`, `ConfirmDialogModal`, `RtlDatePicker`) will remove their remaining per-component `transition: none !important` reduced-motion overrides so the unified policy in `style.css` applies consistently.
- **Watch in review:** Confirm `pointer: coarse` input guard does not enlarge checkboxes or radio inputs.
