'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongodb');

const { normalizeArabicText } = require('../src/domain/phone');
const {
  DEFAULT_MIN_STOCK,
  normalizeInventoryRecord,
  buildInventoryIdFilter,
  computeNextLegacyId,
  parseCsvRows,
  parseInventoryImportPayload,
  adjustInventoryQuantityAtomic,
  ensureInventorySeededFromProducts,
  upsertImportedInventoryRecords,
} = require('../src/domain/inventory');

function createMockCollection(initialDocs = []) {
  const docs = initialDocs.map((d) => ({ ...d }));

  const matchesFilter = (doc, filter) => {
    if (!filter || Object.keys(filter).length === 0) return true;
    if (Array.isArray(filter.$or)) {
      return filter.$or.some((sub) => matchesFilter(doc, sub));
    }
    for (const [k, v] of Object.entries(filter)) {
      if (k === '_id') {
        if (String(doc._id) !== String(v)) return false;
      } else if (v && typeof v === 'object' && '$ne' in v) {
        if (doc[k] === v.$ne) return false;
      } else if (doc[k] !== v) {
        return false;
      }
    }
    return true;
  };

  const applyDotSet = (doc, fields) => {
    for (const [key, val] of Object.entries(fields || {})) {
      if (key.includes('.')) {
        const parts = key.split('.');
        let curr = doc;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!curr[parts[i]] || typeof curr[parts[i]] !== 'object') {
            curr[parts[i]] = {};
          }
          curr = curr[parts[i]];
        }
        curr[parts[parts.length - 1]] = val;
      } else {
        doc[key] = val;
      }
    }
  };

  return {
    docs,
    find(filter = {}) {
      const matched = docs.filter((d) => matchesFilter(d, filter)).map((d) => ({ ...d }));
      return {
        toArray: async () => matched,
        sort: () => ({ toArray: async () => matched }),
        project: () => ({ toArray: async () => matched }),
      };
    },
    async findOne(filter = {}) {
      const found = docs.find((d) => matchesFilter(d, filter));
      return found ? { ...found } : null;
    },
    async insertOne(doc) {
      const toInsert = { ...doc };
      if (!toInsert._id) toInsert._id = new ObjectId();
      docs.push(toInsert);
      return { insertedId: toInsert._id };
    },
    async updateOne(filter, update, options = {}) {
      const idx = docs.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) {
        if (options.upsert) {
          const inserted = { _id: new ObjectId() };
          if (update.$setOnInsert) applyDotSet(inserted, update.$setOnInsert);
          if (update.$set) applyDotSet(inserted, update.$set);
          docs.push(inserted);
          return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1 };
        }
        return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
      }
      if (update.$set) applyDotSet(docs[idx], update.$set);
      return { matchedCount: 1, modifiedCount: 1, upsertedCount: 0 };
    },
    async findOneAndUpdate(filter, update, options = {}) {
      const idx = docs.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) return null;
      const before = { ...docs[idx] };
      if (Array.isArray(update)) {
        // Minimal support for the atomic $max/$add/$ifNull pipeline used by adjustInventoryQuantityAtomic
        const stage = update[0]?.$set || {};
        if (stage.quantity?.$max) {
          const current = Number(docs[idx].quantity ?? 0);
          const delta = Number(stage.quantity.$max[1].$add[1]);
          docs[idx].quantity = Math.max(0, current + delta);
        }
        if (stage.last_updated_legacy !== undefined) {
          docs[idx].last_updated_legacy = stage.last_updated_legacy;
        }
        if (stage.updatedAt !== undefined) {
          docs[idx].updatedAt = stage.updatedAt;
        }
      } else if (update.$set) {
        applyDotSet(docs[idx], update.$set);
      }
      return options.returnDocument === 'before' ? before : { ...docs[idx] };
    },
  };
}

// ============================================================================
// 1. Normalization, Filter & Sequence Helpers
// ============================================================================
test('normalizeInventoryRecord preserves legacy recordId and clamps values', () => {
  const rec = normalizeInventoryRecord({
    _id: new ObjectId('507f1f77bcf86cd799439011'),
    recordId: 'pb_15char_id001',
    legacy_id: 42,
    name: 'غريبة فستق',
    category: 'نواشف',
    quantity: -5,
    min_stock: 10,
    updatedAt: new Date('2026-12-19T12:00:00.000Z'),
  });

  assert.equal(rec.id, 'pb_15char_id001');
  assert.equal(rec.legacy_id, '42');
  assert.equal(rec.name, 'غريبة فستق');
  assert.equal(rec.quantity, 0);
  assert.equal(rec.min_stock, 10);
  assert.equal(rec.updated, '2026-12-19T12:00:00.000Z');

  const fallbackRec = normalizeInventoryRecord({
    _id: new ObjectId('507f1f77bcf86cd799439012'),
    name: 'مقروض',
  });
  assert.equal(fallbackRec.id, '507f1f77bcf86cd799439012');
  assert.equal(fallbackRec.min_stock, DEFAULT_MIN_STOCK);
  assert.equal(normalizeInventoryRecord(null), null);
});

test('buildInventoryIdFilter handles PocketBase IDs, ObjectIds, and empty IDs', () => {
  assert.deepEqual(buildInventoryIdFilter('abc123def456ghi'), { recordId: 'abc123def456ghi' });

  const oid = new ObjectId('507f1f77bcf86cd799439011');
  const oidFilter = buildInventoryIdFilter(oid.toString());
  assert.ok(Array.isArray(oidFilter.$or));
  assert.deepEqual(oidFilter.$or[0], { recordId: oid.toString() });
  assert.equal(String(oidFilter.$or[1]._id), oid.toString());

  assert.deepEqual(buildInventoryIdFilter(''), { recordId: '__invalid_empty_id__' });
});

test('computeNextLegacyId increments max numeric legacy_id safely', () => {
  assert.equal(computeNextLegacyId([]), '1');
  assert.equal(computeNextLegacyId([{ legacy_id: '5' }, { legacy_id: '12' }, { legacy_id: 'x' }]), '13');
});

// ============================================================================
// 2. Import Payload Parsing (JSON & CSV)
// ============================================================================
test('parseInventoryImportPayload parses PocketBase JSON { items } and plain arrays', () => {
  const pbJson = JSON.stringify({
    page: 1,
    totalItems: 2,
    items: [
      { id: 'pb001', legacy_id: '10', name: 'كعك مالح', category: 'نواشف', quantity: 25, min_stock: 8 },
      { id: 'pb002', name: '   ', quantity: 5 }, // skipped (blank name)
      { id: 'pb003', name: 'بسكويت لوز', quantity: -3, min_stock: 4 }, // clamped to 0
    ],
  });

  const result = parseInventoryImportPayload(pbJson);
  assert.equal(result.format, 'json');
  assert.equal(result.skippedCount, 1);
  assert.equal(result.records.length, 2);
  assert.equal(result.records[0].recordId, 'pb001');
  assert.equal(result.records[0].quantity, 25);
  assert.equal(result.records[1].quantity, 0);
  assert.equal(result.records[1].min_stock, 4);

  const arrResult = parseInventoryImportPayload([
    { itemName: 'معمول تمر', qty: '14', threshold: '3' },
  ]);
  assert.equal(arrResult.format, 'json');
  assert.equal(arrResult.records[0].name, 'معمول تمر');
  assert.equal(arrResult.records[0].quantity, 14);
  assert.equal(arrResult.records[0].min_stock, 3);
});

test('parseCsvRows and parseInventoryImportPayload handle UTF-8 BOM, quoted commas, and Arabic headers', () => {
  const csv = '\uFEFFid,legacy_id,name,category,quantity,min_stock\r\n'
    + 'pb100,1,"غريبة, بالفستق",نواشف,18,6\r\n'
    + 'pb101,2,"كعك ""فاخر""",حلويات,12,\r\n'
    + 'pb102,3,,نواشف,5,5\r\n';

  const rows = parseCsvRows(csv);
  assert.equal(rows.length, 4);
  assert.equal(rows[1][2], 'غريبة, بالفستق');
  assert.equal(rows[2][2], 'كعك "فاخر"');

  const parsed = parseInventoryImportPayload(csv);
  assert.equal(parsed.format, 'csv');
  assert.equal(parsed.skippedCount, 1);
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.records[0].recordId, 'pb100');
  assert.equal(parsed.records[0].name, 'غريبة, بالفستق');
  assert.equal(parsed.records[0].quantity, 18);
  assert.equal(parsed.records[1].name, 'كعك "فاخر"');
  assert.equal(parsed.records[1].min_stock, DEFAULT_MIN_STOCK);
});

test('parseInventoryImportPayload throws SyntaxError on malformed JSON', () => {
  assert.throws(() => parseInventoryImportPayload('{"items": [broken'), SyntaxError);
});

// ============================================================================
// 3. Atomic Quantity Adjustments
// ============================================================================
test('adjustInventoryQuantityAtomic clamps deductions at 0 and tracks actualDeducted', async () => {
  const invColl = createMockCollection([
    { _id: new ObjectId(), recordId: 'pb_item_1', name: 'غريبة', quantity: 5, min_stock: 2 },
  ]);

  const first = await adjustInventoryQuantityAtomic(invColl, 'pb_item_1', -3);
  assert.equal(first.found, true);
  assert.equal(first.previousStock, 5);
  assert.equal(first.newStock, 2);
  assert.equal(first.actualDeducted, 3);

  const overDeduct = await adjustInventoryQuantityAtomic(invColl, 'pb_item_1', -10);
  assert.equal(overDeduct.previousStock, 2);
  assert.equal(overDeduct.newStock, 0);
  assert.equal(overDeduct.actualDeducted, 2);

  const restock = await adjustInventoryQuantityAtomic(invColl, 'pb_item_1', 7);
  assert.equal(restock.previousStock, 0);
  assert.equal(restock.newStock, 7);
  assert.equal(restock.actualDeducted, 0);

  const missing = await adjustInventoryQuantityAtomic(invColl, 'does_not_exist', -1);
  assert.equal(missing.found, false);
});

// ============================================================================
// 4. Lazy Auto-Seed & Idempotency
// ============================================================================
test('ensureInventorySeededFromProducts preserves existing recordId, skips hasStorage:false, and is idempotent', async () => {
  const invColl = createMockCollection([
    { _id: new ObjectId(), recordId: 'existing_pb_1', legacy_id: '7', name: 'مقروض', normalizedName: normalizeArabicText('مقروض'), quantity: 20, min_stock: 5 },
  ]);
  const prodColl = createMockCollection([
    { _id: new ObjectId(), name: 'غريبة فستق', category: 'نواشف', hasStorage: true, inventoryLink: { recordId: 'old_pb_99', legacyId: '9', itemName: 'غريبة فستق', conversionFactor: 1 } },
    { _id: new ObjectId(), name: 'مقروظ', category: 'نواشف', hasStorage: true }, // different spelling but same? No, test exact hamza variant
    { _id: new ObjectId(), name: 'كعك حالي', category: 'نواشف', hasStorage: true },
    { _id: new ObjectId(), name: 'خدمة تغليف', category: 'خدمات', hasStorage: false },
  ]);
  // Ensure normalized match works for Arabic alef/taa marbuta
  prodColl.docs[1].name = 'مقروض';

  const firstRun = await ensureInventorySeededFromProducts({
    inventoryCollection: invColl,
    productsCollection: prodColl,
    normalizeArabicText,
  });

  assert.equal(firstRun.totalProducts, 3);
  assert.equal(firstRun.newlyCreated, 2); // old_pb_99 preserved + كعك حالي created
  assert.equal(firstRun.newlyMatched, 1); // مقروض linked to existing_pb_1
  assert.ok(invColl.docs.some((d) => d.recordId === 'old_pb_99' && d.legacy_id === '9' && d.quantity === 0));
  assert.ok(!invColl.docs.some((d) => d.name === 'خدمة تغليف'));
  assert.equal(prodColl.docs[1].inventoryLink.recordId, 'existing_pb_1');

  const secondRun = await ensureInventorySeededFromProducts({
    inventoryCollection: invColl,
    productsCollection: prodColl,
    normalizeArabicText,
  });
  assert.equal(secondRun.alreadyLinked, 3);
  assert.equal(secondRun.newlyCreated, 0);
  assert.equal(secondRun.newlyMatched, 0);
});

// ============================================================================
// 5. Import Upsert & Product Link Reconciliation
// ============================================================================
test('upsertImportedInventoryRecords updates existing by recordId/normalized Arabic name and reconciles product links', async () => {
  const invColl = createMockCollection([
    { _id: new ObjectId(), recordId: 'pb_keep_1', legacy_id: '1', name: 'غريبة', normalizedName: normalizeArabicText('غريبة'), category: 'نواشف', quantity: 0, min_stock: 5 },
  ]);
  const prodColl = createMockCollection([
    { _id: new ObjectId(), name: 'غريبة', category: 'نواشف', hasStorage: true, inventoryLink: { recordId: 'pb_keep_1', legacyId: '1', itemName: 'غريبة', conversionFactor: 1 } },
    { _id: new ObjectId(), name: 'بقلاوه فستق', category: 'شرقي', hasStorage: true },
  ]);

  const summary = await upsertImportedInventoryRecords({
    inventoryCollection: invColl,
    productsCollection: prodColl,
    normalizeArabicText,
    records: [
      { recordId: 'pb_keep_1', legacy_id: '1', name: 'غريبة باللوز', category: 'نواشف', quantity: 40, min_stock: 10 },
      { recordId: 'pb_new_2', legacy_id: '2', name: 'بقلاوة فستق', category: 'شرقي', quantity: 15, min_stock: 3 },
    ],
  });

  assert.equal(summary.imported, 2);
  assert.equal(summary.updated, 1);
  assert.equal(summary.created, 1);
  assert.equal(summary.linkedProducts, 2);

  const updatedGhoriba = invColl.docs.find((d) => d.recordId === 'pb_keep_1');
  assert.equal(updatedGhoriba.quantity, 40);
  assert.equal(updatedGhoriba.min_stock, 10);
  assert.equal(prodColl.docs[0].inventoryLink.itemName, 'غريبة باللوز');
  assert.equal(prodColl.docs[1].inventoryLink.recordId, 'pb_new_2');
});
