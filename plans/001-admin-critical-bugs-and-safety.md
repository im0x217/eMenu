# 001: Fix Admin Edit User Wipe, Danger-Dialog Focus, Unchecked Backup Download & Production/Inventory States

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `correctness`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
Four live operational bugs directly impact daily Company Management System workflows:
1. Clicking Edit on a user in `AdminUsersTab` opens an empty Create form (or loads a stale user) because the `props.modalOpen` watcher immediately overwrites the locally populated form with `props.initialUser`.
2. `ConfirmDialogModal` unconditionally auto-focuses the Confirm button even on `variant === 'danger'`, so pressing `Enter` or `Space` triggers irreversible deletions; meanwhile `AdminUsersTab` and `AdminSettingsTab` modals omit explicit Cancel buttons in `.modal-footer`.
3. `AdminSettingsTab.downloadBackup()` reads `res.blob()` without checking `res.ok`, downloading 404/500 JSON error bodies as `.json` backup files alongside a false success toast.
4. `AdminProductionTab` hides negative profit margins with `Math.max(0, ...)` and renders empty-state + skeleton simultaneously during initial load (causing a ~240px CLS snap), while `InventoryTab` masks network failures as empty search filter results.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `frontend/src/components/AdminUsersTab.vue:149-155, 207-230`
```html
            <div class="modal-footer mt-4">
              <button type="submit" class="btn btn-primary btn-modal-save" :disabled="saving">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 6px;"><polyline points="20 6 9 17 4 12"></polyline></svg>
                {{ saving ? 'جاري الحفظ…' : 'حفظ البيانات' }}
              </button>
            </div>
```
```js
    watch(
      () => props.modalOpen,
      (isOpen) => {
        if (isOpen) {
          populateForm(props.initialUser);
          nextTick(() => {
            if (!props.isMobileScreen && nameInputRef.value) {
              nameInputRef.value.focus();
            }
          });
        }
      },
      { immediate: true }
    );

    const openUserModal = (user = null) => {
      populateForm(user);
      emit('update:modalOpen', true);
      nextTick(() => {
        if (!props.isMobileScreen && nameInputRef.value) {
          nameInputRef.value.focus();
        }
      });
    };
```

### `frontend/src/components/ConfirmDialogModal.vue:54-56`
```js
        if (confirmBtnRef.value) {
          confirmBtnRef.value.focus({ preventScroll: true });
        }
```

### `frontend/src/components/AdminSettingsTab.vue:185-194, 224-237, 270-289`
```html
          <div class="modal-footer">
            <button
              type="button"
              @click="confirmResetOrders"
              class="btn btn-danger d-flex align-items-center gap-2"
              :disabled="resetConfirmText.trim() !== 'مسح البيانات' || resetLoading"
            >
              <span>{{ resetLoading ? 'جاري المسح…' : 'نعم، قم بالمسح النهائي' }}</span>
            </button>
          </div>
```
```js
    const fetchBackups = async () => {
      try {
        const res = await props.adminFetch('/api/admin/backups');
        if (res.ok) {
          const data = await res.json();
          backups.value = data.backups || [];
          if (data.backupDir) {
            backupDir.value = data.backupDir;
          }
        }
      } catch (e) {
        console.error('Fetch backups error', e);
      }
    };
```
```js
    const downloadBackup = (id, fileName) => {
      const url = `/api/admin/backup/${id}/download`;
      props.adminFetch(url)
        .then((res) => res.blob())
        .then((blob) => {
          const dlUrl = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = fileName || `emenu-backup-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.URL.revokeObjectURL(dlUrl);
          toast.show('تم بدء تنزيل النسخة الاحتياطية', 'success');
        })
        .catch((err) => {
          console.error('Download backup error', err);
          toast.show('فشل تنزيل النسخة الاحتياطية', 'danger');
        });
    };
```

### `frontend/src/components/AdminProductionTab.vue:42-56, 430, 462, 496`
```html
        <div v-if="chefs.length === 0" class="empty-chefs-placeholder text-center py-5">
          ...
        </div>

        <!-- SKELETON CHEFS GRID -->
        <div v-if="chefsLoading" class="chefs-cards-grid">
```
```html
<!-- line 430 -->
<span class="kpi-box-number text-mono text-dark">{{ formatCurrency(Math.max(0, (reportData.grandTotalRevenue || 0) - (reportData.grandTotalCost || 0))) }}</span>
<!-- line 462 -->
<strong class="val text-mono text-primary">{{ formatCurrency(Math.max(0, cReport.totalRevenue - cReport.totalCost)) }}</strong>
<!-- line 496 -->
<td class="text-mono text-primary text-bold">{{ formatCurrency(Math.max(0, p.revenue - p.cost)) }}</td>
```

### `frontend/src/components/InventoryTab.vue:301-322, 1096-1098`
```html
      <div v-if="loading" class="inv-loading-state">
        <div class="inv-loader-spinner"></div>
        <p>جاري تحميل بيانات المستودع والمخزون…</p>
      </div>

      <div v-else-if="filteredItems.length === 0" class="inv-empty-state">
        ...
        <h3>لا توجد أصناف تطابق معايير البحث</h3>
        <p>يرجى تجربة كلمة بحث أخرى أو إعادة ضبط الفلاتر الحالية.</p>
        <button
          type="button"
          class="inv-btn inv-btn-outline"
          @click="resetFilters"
        >
          إعادة ضبط جميع الفلاتر
        </button>
      </div>
```
```js
        } catch (pbErr) {
          toast.show('تعذر تحميل بيانات المخزون من المستودع', 'warning');
        }
```

## Repo Conventions to Match
Follow existing Vue 3 Composition API + Arabic RTL conventions (`frontend/src/components/ConfirmDialogModal.vue:120-150` and `.agents/skills/applying-emenu-brand/SKILL.md`):
- Use semantic classes (`btn btn-outline`, `text-danger`, `text-primary`), typographic Arabic ellipsis `…` (never `...`), and `aria-hidden="true"` on decorative SVGs.
- Wrap negative currency displays in `dir="ltr"` / `<bdi>` so minus signs stay attached to numbers in RTL.
- All modified Vue files must pass `npm run ux:audit` with `0` errors and `0` warnings.

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `frontend/src/components/AdminUsersTab.vue`
  - `frontend/src/views/AdminView.vue` (only `pendingEditUser` reset / `open-modal` wiring if using parent-driven modal state)
  - `frontend/src/components/ConfirmDialogModal.vue`
  - `frontend/src/components/AdminSettingsTab.vue`
  - `frontend/src/components/AdminProductionTab.vue`
  - `frontend/src/components/InventoryTab.vue`
  - `frontend/src/__tests__/admin-safety.test.js` (new unit test file)
- **Out of scope (do NOT touch):**
  - Backend Express routes (`server.js`, `src/`), raw hex CSS migration, unrelated tabs (`AdminAnalyticsTab`, `AdminEmployeesTab`, `AdminCategoriesTab`), or storefront views.

## Step-by-Step Implementation

1. **Fix Edit User state wipe & missing Cancel button** in `frontend/src/components/AdminUsersTab.vue` (and `AdminView.vue` if needed):
   - Add a local `let seededByOpenCall = false;` flag in `setup()`. In `openUserModal(user = null)`, set `seededByOpenCall = true`, call `populateForm(user)`, and emit `'update:modalOpen', true`.
   - In the `props.modalOpen` watcher: when `isOpen` is `true`, only call `populateForm(props.initialUser)` if `!seededByOpenCall`; always reset `seededByOpenCall = false` when `isOpen` becomes `false` (or when handled). Also ensure closing the modal emits `'update:modalOpen', false` cleanly.
   - Add `<button type="button" class="btn btn-outline" @click="closeUserModal">إلغاء</button>` before the primary submit button inside `.modal-footer` (`line 149-154`).
   - **Verify:** Inspect `AdminUsersTab.vue` diff and confirm `openUserModal(user)` preserves `user._id`, `user.name`, `user.role`, and `user.shopAccess` when `props.modalOpen` flips to `true`.

2. **Focus Cancel button on destructive dialogs** in `frontend/src/components/ConfirmDialogModal.vue`:
   - Add `ref="cancelBtnRef"` to the Cancel `<button>` in the template and declare `const cancelBtnRef = ref(null);` in `<script setup>`.
   - In the open watcher (`lines 54-56`), focus `cancelBtnRef.value` when `confirmStore.variant === 'danger'` (fallback to `confirmBtnRef.value` if missing), and focus `confirmBtnRef.value` for non-danger variants.
   - **Verify:** `ConfirmDialogModal.vue` focuses Cancel on `variant === 'danger'` and Confirm on `primary`.

3. **Guard backup downloads, add backups loading/error states, and add Reset modal Cancel button** in `frontend/src/components/AdminSettingsTab.vue`:
   - In `downloadBackup(id, fileName)`: before `.then((res) => res.blob())`, check `if (!res.ok) throw new Error('HTTP ' + res.status);` so failed responses jump to `.catch(...)` and display `'فشل تنزيل النسخة الاحتياطية'` instead of saving a broken `.json` file.
   - Add `backupsLoading = ref(false)` and `backupsError = ref('')` in `fetchBackups()` with a Retry button in the backups UI.
   - Add `<button type="button" class="btn btn-outline" @click="closeResetModal">إلغاء</button>` inside `.modal-footer` (`lines 185-194`).
   - **Verify:** `downloadBackup` rejects non-2xx responses and never calls `URL.createObjectURL` on error payloads.

4. **Fix concurrent skeleton/empty state and stop clamping negative profit** in `frontend/src/components/AdminProductionTab.vue`:
   - Change line `42` and line `55` so loading is checked first:
     `<div v-if="chefsLoading" class="chefs-cards-grid">` → `<div v-else-if="chefs.length === 0" class="empty-chefs-placeholder ...">` → `<div v-else class="chefs-cards-grid">`.
   - Remove `Math.max(0, ...)` at lines `430`, `462`, `496` (and check the mobile card block around lines `501-540` for any corresponding profit line). Compute `const profit = revenue - cost;`, render `formatCurrency(profit)` with `dir="ltr"`, and apply `text-danger` when `profit < 0`.
   - **Verify:** Search `AdminProductionTab.vue` for `Math.max(0` and confirm zero profit-clamping remains.

5. **Add explicit error state with Retry** in `frontend/src/components/InventoryTab.vue`:
   - Add `const loadError = ref(false);`. Reset `loadError.value = false` at the start of `fetchInventory`, and set `loadError.value = true` inside the inner `catch (pbErr)` block (`line 1096`).
   - Insert `<div v-else-if="loadError" class="inv-empty-state inv-error-state">` between `v-if="loading"` (`line 301`) and `v-else-if="filteredItems.length === 0"` (`line 306`) with an Arabic error heading and `<button type="button" class="inv-btn inv-btn-primary" @click="fetchInventory(true)">إعادة المحاولة</button>`.
   - **Verify:** Empty search state no longer renders when both API and PocketBase fetches fail.

6. **Run automated checks:**
   - **Verify:** `npm run ux:audit` → `0` Errors, `0` Warnings.
   - **Verify:** `npm run build` → exits `0`.

## Test Plan
- **File:** `frontend/src/__tests__/admin-safety.test.js` (mirroring Vitest conventions in `frontend/src/` if existing tests exist, or standard Vitest + Vue Test Utils mount/unit helpers).
- **Cases to cover:**
  1. `AdminUsersTab`: calling `openUserModal({ _id: 'u1', name: 'أحمد', role: 'admin', shopAccess: 'shop2' })` keeps `editingUser._id === 'u1'` after `modalOpen` becomes `true` with `initialUser: null`.
  2. `ConfirmDialogModal`: opening with `variant: 'danger'` focuses Cancel rather than Confirm; `variant: 'primary'` focuses Confirm.
  3. `AdminSettingsTab.downloadBackup`: non-OK `res` (`ok: false, status: 500`) triggers error toast and does not create an object URL.
  4. `AdminProductionTab`: when `chefsLoading === true` and `chefs.length === 0`, only skeleton renders (not empty placeholder); negative `revenue - cost` renders negative value with `text-danger`.
  5. `InventoryTab`: when primary + PocketBase fetches reject, error state + retry button renders instead of empty-filter view.

## Machine-Checkable Done Criteria
- `npm run ux:audit` → exits `0` (`Warnings: 0`, `Errors: 0`).
- `npm run build` → exits `0`.
- `npm test` → exits `0` (`37/37` backend tests pass).
- `npm run test:frontend` → exits `0` once `vitest` is available in `frontend/node_modules`.

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- `AdminUsersTab`'s `initialUser` prop is mutated or reset asynchronously by `AdminView` in a way that conflicts with `seededByOpenCall` (check `AdminView.vue:1560-1569, 7432-7436` first).
- Mobile card markup in `AdminProductionTab.vue:501-560` uses a separate profit helper or computed array not visible in lines `425-505`.
- `vitest` cannot be run locally without installing devDependencies outside plan scope (report mechanical `ux:audit` + `build` pass and flag `vitest` missing).

## Maintenance Note
- **Future interactions:** When `AdminView.vue` user modal state is migrated to a Pinia store, `props.initialUser` and `seededByOpenCall` can simplify to a single store action `openUserModal(user)`.
- **Watch in review:** Ensure `dir="ltr"` on negative profit cells in `AdminProductionTab.vue` preserves Arabic currency suffix (`د.ل`) cleanly without reversing digits.
