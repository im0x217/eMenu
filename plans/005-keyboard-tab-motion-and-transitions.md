# 005: Fix Keyboard Utility Latency, Serial Tab Lag, `transition: all`, & Easing Tokens

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `performance`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
Frequent power-user and cashier workflows in the Company Management System pay unnecessary animation latency and sluggish exit curves:
1. Keyboard-triggered Command Palette (`AdminView.vue:5389`) and `AdminShortcutsModal` (`AdminShortcutsModal.vue:16`) run 220–320ms `<Transition name="modal-spring-fade">` animations on every toggle, and `.palette-item.highlighted` shifts horizontally (`translateX(-2px)`) on every ArrowUp/ArrowDown keypress.
2. Admin tab switching (`AdminView.vue:201`) uses `mode="out-in"`, forcing a serial `95ms` leave + `220ms` enter (`315ms`) delay before the incoming tab mounts.
3. 17+ UI exits use `ease-in` or `cubic-bezier(0.4, 0, 1, 1)` (slowing down at the exact instant the user clicks close), while 45 rules use `transition: all` (leaking layout/paint animations) and 115 inline `cubic-bezier(...)` rules lack shared tokens in `tokens.json`.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `frontend/src/views/AdminView.vue:189-203, 5388-5392, 21346-21350, 23187-23206`
```html
          <div class="main-title-wrap">
            <h1>{{ tabTitles[activeTab] }}</h1>
            <Transition name="fade-badge" mode="out-in">
              <span v-if="currentTabCountBadge" class="header-count-badge" :key="activeTab + (activeTab === 'production' ? productionSubTab : '')">
                {{ currentTabCountBadge }}
              </span>
            </Transition>
          </div>
...
        <div class="tab-content-wrapper">
          <Transition name="admin-tab-fade" mode="out-in">
            <div :key="activeTab" class="active-tab-container">
```
```html
  <!-- COMMAND PALETTE MODAL -->
  <Transition name="modal-spring-fade">
  <div v-if="commandPaletteOpen" class="command-palette-backdrop" @click.self="commandPaletteOpen = false">
```
```css
.palette-item.highlighted,
.palette-item:hover {
  background: rgba(245, 158, 11, 0.12);
  transform: translateX(-2px);
}
```
```css
.admin-tab-fade-enter-active {
  transition:
  opacity 0.21s cubic-bezier(0.32, 0.72, 0, 1),
  transform 0.22s cubic-bezier(0.32, 0.72, 0, 1);
  will-change: opacity, transform;
}

.admin-tab-fade-leave-active {
  transition: opacity 0.095s cubic-bezier(0.4, 0, 1, 1);
  will-change: opacity;
}
```

### `frontend/src/components/AdminShortcutsModal.vue:16-18`
```html
  <Transition name="modal-spring-fade">
    <div v-if="open" class="modal-overlay" @click.self="emit('close')">
```

### `frontend/src/App.vue:90-95` & `frontend/src/assets/admin-tabs-shared.css:386`
```css
.view-spring-leave-active {
  transition:
    opacity 0.16s cubic-bezier(0.4, 0, 1, 1),
    transform 0.18s cubic-bezier(0.4, 0, 1, 1);
  will-change: opacity, transform;
}
```
```css
  transition: all 0.15s ease;
```

## Repo Conventions to Match
- Design tokens live in `frontend/src/tokens/tokens.json` and compile via `npm run tokens:build` (`scripts/build-tokens.js` prefixes keys under `global.<group>` as `--<group>-<kebab-key>`, with optional ergonomic aliases in `tokens.css` or `style.css`).
- Target easing & duration tokens (from `improve-animations` / `audit.md`):
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
  - Duration budgets: `100–160ms` press, `125–200ms` popovers, `150–250ms` dropdowns, `200–500ms` modals/drawers, `< 120ms` opacity-only tab swaps (instant for keyboard utilities).

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `frontend/src/tokens/tokens.json` (+ regenerated `tokens.css` / `tokens.js` via `npm run tokens:build`)
  - `frontend/src/components/AdminShortcutsModal.vue`
  - `frontend/src/views/AdminView.vue`
  - `frontend/src/App.vue`
  - `frontend/src/style.css`
  - `frontend/src/assets/admin-tabs-shared.css`
  - `frontend/src/components/ConfirmDialogModal.vue`, `BottomCartBar.vue`, `BottomNav.vue`, `InventoryTab.vue`, `AdminCategoriesTab.vue`, `AdminTagsTab.vue`, `AdminProductionTab.vue`, `AdminCarouselTab.vue`, `ProductCard.vue`, `SetPasswordModal.vue`, `AccountView.vue`, `ShopView.vue`, `CartView.vue` (strictly for replacing `transition: all` and `ease-in` exits)
- **Out of scope (do NOT touch):**
  - Converting `@keyframes` modals/popovers to `<Transition>` or `Toast.vue` swipe velocity (Wave 2), `prefers-reduced-motion` wildcard edits (Plan `006`), or modifying markup beyond removing the two `<Transition>` wrappers and `mode="out-in"`.

## Step-by-Step Implementation

1. **Add canonical motion tokens to `frontend/src/tokens/tokens.json` and compile:**
   - Under `global` in `tokens.json`, add a `motion` group with `easeOut` (`cubic-bezier(0.23, 1, 0.32, 1)`), `easeInOut` (`cubic-bezier(0.77, 0, 0.175, 1)`), `easeDrawer` (`cubic-bezier(0.32, 0.72, 0, 1)`), `durationPress` (`140ms`), `durationPopover` (`180ms`), `durationDropdown` (`200ms`), `durationModal` (`220ms`), and `durationSheet` (`300ms`).
   - Expose clean shorthand aliases (`--ease-out: var(--motion-ease-out);`, `--ease-in-out: var(--motion-ease-in-out);`, `--ease-drawer: var(--motion-ease-drawer);`) in `:root` in `frontend/src/style.css` (without any self-referencing cycle!).
   - **Verify:** `npm run tokens:build && npm run ux:audit` exits `0` with zero cyclic token errors.

2. **Make keyboard utilities instant & remove horizontal arrow-key jump:**
   - Remove `<Transition name="modal-spring-fade">` and `</Transition>` around Command Palette (`AdminView.vue:5389, 5434`) and `AdminShortcutsModal.vue:16`.
   - Remove `transform: translateX(-2px);` from `.palette-item.highlighted, .palette-item:hover` (`AdminView.vue:21349`) and remove `transform` from `.palette-item` transition (`21343`).
   - **Verify:** Opening Command Palette (`Ctrl+Space` / `Alt+/`) and Shortcuts (`?`) renders instantaneously; holding `ArrowDown` highlights rows cleanly with zero horizontal jitter.

3. **Eliminate serial `mode="out-in"` latency on Admin tabs & header badge:**
   - Remove `mode="out-in"` from `<Transition name="admin-tab-fade">` (`AdminView.vue:201`) and `<Transition name="fade-badge">` (`AdminView.vue:191`), updating `.admin-tab-fade-enter-active` (`23187`) to `opacity 120ms var(--ease-out)` (and dropping `.admin-tab-fade-leave-active` or setting instant exit so the incoming tab mounts on frame 1).
   - **Verify:** Switching Admin tabs renders the new tab immediately without waiting 95ms on the old tab.

4. **Replace all `ease-in` / `cubic-bezier(0.4, 0, 1, 1)` UI exit curves with `var(--ease-out)` / `var(--ease-drawer)`:**
   - Update `frontend/src/App.vue:92-93`, `frontend/src/views/AdminView.vue:23195`, `frontend/src/components/ConfirmDialogModal.vue:305`, `frontend/src/components/BottomCartBar.vue:286`, `frontend/src/components/BottomNav.vue:303`, `frontend/src/style.css:310-311, 891, 957, 1033, 1043, 1078, 1102`, `frontend/src/views/ShopView.vue:1944, 1964`, and `frontend/src/views/CartView.vue:2040, 2060`.
   - **Verify:** Search `frontend/src` for `ease-in[^-]` and `cubic-bezier\(0\.4,\s*0,\s*1,\s*1\)` → `0` UI exit matches remain.

5. **Replace all 45 `transition: all` declarations with explicit property lists:**
   - Inspect each of the 45 rules (`admin-tabs-shared.css:386`, `style.css:818, 845`, `AdminView.vue`, `InventoryTab.vue`, `AdminCategoriesTab.vue`, `AdminTagsTab.vue`, `AdminProductionTab.vue`, `AdminCarouselTab.vue`, `ProductCard.vue`, `SetPasswordModal.vue`, `AccountView.vue`) and replace `all` with only the properties actually mutated in `:hover`/`:focus`/`:active`/state classes (e.g., `background-color, border-color, color, box-shadow, transform`).
   - **Verify:** Search `frontend/src` for `transition:\s*all` → `0` matches.

## Test Plan
- Run `npm run tokens:build`, `npm run ux:audit`, and `npm run build` after all edits.

## Machine-Checkable Done Criteria
- `npm run tokens:build` → exits `0`.
- `npm run ux:audit` → exits `0` (`Warnings: 0`, `Errors: 0`).
- `npm run build` → exits `0`.
- Search `frontend/src` for `transition:\s*all` → `0` matches.
- Search `frontend/src` for `cubic-bezier\(0\.4,\s*0,\s*1,\s*1\)` → `0` matches.

## Feel Check (Verification in Browser DevTools)
- Press `Ctrl+Space` (Command Palette) and `?` (Shortcuts): confirm both open and close instantaneously with zero 220ms drag, and pressing ArrowDown moves selection smoothly with zero horizontal shift.
- Switch rapidly between Admin tabs (`Orders` → `Analytics` → `Inventory`): confirm the new tab mounts immediately without a 315ms blank gap.
- In DevTools Animations panel at 10% speed, close a modal / `ConfirmDialogModal` and confirm dismissal snaps immediately at start (`ease-out`) instead of dragging (`ease-in`).

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- `scripts/build-tokens.js` rejects a `motion` key type in `tokens.json` (inspect `build-tokens.js` lines `52-140`—only `global` group flattening runs, so `"type": "cubicBezier"` / `"duration"` should flatten cleanly, but verify before editing other files).
- Removing `mode="out-in"` on `.active-tab-container` causes overlapping dual tabs during simultaneous enter+leave (if keeping a leave transition, set `leave-active` to `display: none` / instant exit rather than overlapping two heavy tabs in flow).

## Maintenance Note
- **Future interactions:** Wave 2 migration of `@keyframes` overlays to `<Transition>` and `Toast.vue` spring settle will consume `--ease-out`, `--ease-drawer`, and `--duration-*` tokens defined here.
- **Watch in review:** Never place `--ease-out: var(--ease-out)` inside `:root`; alias `--ease-out: var(--motion-ease-out)` so `ux:audit` Guard A stays green.
