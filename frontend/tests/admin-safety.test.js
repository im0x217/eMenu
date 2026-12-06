import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '..', 'src');

function readComponent(relPath) {
  return fs.readFileSync(path.join(srcDir, relPath), 'utf8');
}

describe('Plan 001 admin critical bugs and safety guards', () => {
  it('AdminUsersTab guards openUserModal against initialUser overwrite and provides Cancel button', () => {
    const sfc = readComponent('components/AdminUsersTab.vue');
    expect(sfc).toContain('let seededByOpenCall = false;');
    expect(sfc).toContain('if (!seededByOpenCall)');
    expect(sfc).toContain('@click="closeUserModal">إلغاء</button>');
  });

  it('ConfirmDialogModal focuses Cancel button by default for danger dialogs', () => {
    const sfc = readComponent('components/ConfirmDialogModal.vue');
    expect(sfc).toContain('const cancelBtnRef = ref(null);');
    expect(sfc).toContain('ref="cancelBtnRef"');
    expect(sfc).toMatch(/confirmStore\.variant === 'danger'[\s\S]*cancelBtnRef\.value/);
  });

  it('AdminSettingsTab guards backup downloads, tracks backupsLoading/backupsError, and has reset Cancel button', () => {
    const sfc = readComponent('components/AdminSettingsTab.vue');
    expect(sfc).toContain("if (!res.ok) throw new Error('HTTP ' + res.status);");
    expect(sfc).toContain('const backupsLoading = ref(false);');
    expect(sfc).toContain("const backupsError = ref('');");
    expect(sfc).toContain('v-if="backupsLoading"');
    expect(sfc).toContain('v-else-if="backupsError"');
    expect(sfc).toContain('@click="fetchBackups">إعادة المحاولة</button>');
    expect(sfc).toContain('@click="closeResetModal">إلغاء</button>');
  });

  it('AdminProductionTab uses mutually exclusive chef list states and never clamps negative profit', () => {
    const sfc = readComponent('components/AdminProductionTab.vue');
    const loadingIdx = sfc.indexOf('v-if="chefsLoading"');
    const emptyIdx = sfc.indexOf('v-else-if="chefs.length === 0"');
    const gridIdx = sfc.indexOf('<div v-else class="chefs-cards-grid">');
    expect(loadingIdx).toBeGreaterThan(-1);
    expect(emptyIdx).toBeGreaterThan(loadingIdx);
    expect(gridIdx).toBeGreaterThan(emptyIdx);
    expect(sfc).not.toMatch(/Math\.max\(\s*0\s*,/);
    expect(sfc).toContain("? 'text-danger'");
    expect(sfc).toContain('dir="ltr"');
  });

  it('InventoryTab exposes explicit loadError state with Retry button between loading and empty states', () => {
    const sfc = readComponent('components/InventoryTab.vue');
    expect(sfc).toContain('const loadError = ref(false);');
    expect(sfc).toContain('loadError.value = false;');
    expect(sfc).toContain('loadError.value = true;');
    const loadingIdx = sfc.indexOf('v-if="loading"');
    const errorIdx = sfc.indexOf('v-else-if="loadError"');
    const emptyIdx = sfc.indexOf('v-else-if="filteredItems.length === 0"');
    expect(loadingIdx).toBeGreaterThan(-1);
    expect(errorIdx).toBeGreaterThan(loadingIdx);
    expect(emptyIdx).toBeGreaterThan(errorIdx);
    expect(sfc).toContain('إعادة المحاولة');
  });
});
