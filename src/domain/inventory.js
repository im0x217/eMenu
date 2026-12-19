'use strict';

const { ObjectId } = require('mongodb');

/**
 * Default minimum stock alert threshold for newly seeded/imported items.
 */
const DEFAULT_MIN_STOCK = 5;

/**
 * Strip UTF-8 BOM if present.
 * @param {string} text
 * @returns {string}
 */
function stripBom(text) {
  if (typeof text !== 'string') return '';
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Normalize an integer quantity/threshold safely (>= 0).
 * @param {unknown} value
 * @param {number} [fallback=0]
 * @returns {number}
 */
function toNonNegativeInt(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  const cleaned = typeof value === 'string' ? value.trim().replace(/,/g, '') : value;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.round(parsed));
}

/**
 * Convert a MongoDB `emenu2.inventory` document to the API contract expected by the frontend.
 * Preserves legacy PocketBase string IDs via `recordId`.
 * @param {Record<string, any> | null | undefined} doc
 * @returns {Record<string, any> | null}
 */
function normalizeInventoryRecord(doc) {
  if (!doc || typeof doc !== 'object') return null;
  const id = doc.recordId ? String(doc.recordId) : (doc._id ? String(doc._id) : '');
  const updatedRaw = doc.updatedAt || doc.updated || doc.last_updated_legacy || '';
  const updatedIso = updatedRaw instanceof Date ? updatedRaw.toISOString() : String(updatedRaw || '');

  return {
    id,
    legacy_id: doc.legacy_id !== undefined && doc.legacy_id !== null ? String(doc.legacy_id) : '',
    name: doc.name ? String(doc.name) : '',
    category: doc.category ? String(doc.category) : '',
    quantity: toNonNegativeInt(doc.quantity, 0),
    min_stock: typeof doc.min_stock === 'number' && Number.isFinite(doc.min_stock)
      ? Math.max(0, Math.round(doc.min_stock))
      : DEFAULT_MIN_STOCK,
    updated: updatedIso,
    last_updated_legacy: doc.last_updated_legacy
      ? String(doc.last_updated_legacy)
      : updatedIso,
  };
}

/**
 * Build a MongoDB filter matching either a preserved PocketBase `recordId` string
 * or a MongoDB `_id` ObjectId when valid.
 * @param {string | ObjectId} recordId
 * @returns {Record<string, any>}
 */
function buildInventoryIdFilter(recordId) {
  const trimmed = String(recordId || '').trim();
  if (!trimmed) {
    return { recordId: '__invalid_empty_id__' };
  }
  if (ObjectId.isValid(trimmed) && String(new ObjectId(trimmed)) === trimmed) {
    return {
      $or: [
        { recordId: trimmed },
        { _id: new ObjectId(trimmed) },
      ],
    };
  }
  return { recordId: trimmed };
}

/**
 * Compute the next sequential numeric string `legacy_id` from existing inventory docs.
 * @param {Array<Record<string, any>>} existingDocs
 * @returns {string}
 */
function computeNextLegacyId(existingDocs) {
  let maxId = 0;
  if (Array.isArray(existingDocs)) {
    for (const doc of existingDocs) {
      const parsed = parseInt(doc?.legacy_id, 10);
      if (Number.isInteger(parsed) && parsed > maxId) {
        maxId = parsed;
      }
    }
  }
  return String(maxId + 1);
}

/**
 * Parse RFC-4180 CSV text into an array of row string arrays.
 * Supports quoted fields, commas/newlines inside quotes, escaped double quotes (`""`), CRLF/LF.
 * @param {string} csvText
 * @returns {string[][]}
 */
function parseCsvRows(csvText) {
  const input = stripBom(csvText);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const FIELD_ALIASES = Object.freeze({
  recordId: ['recordid', 'record_id', 'id', 'pb_id', 'pbid', 'pbrecordid'],
  legacy_id: ['legacy_id', 'legacyid', 'legacy', 'code', 'num', 'number', 'رقم الصنف', 'الرقم'],
  name: ['name', 'itemname', 'item_name', 'title', 'productname', 'الاسم', 'اسم الصنف', 'الصنف'],
  category: ['category', 'cat', 'group', 'الفئة', 'التصنيف'],
  quantity: ['quantity', 'qty', 'stock', 'count', 'amount', 'الكمية', 'الرصيد', 'الرصيد الكلي'],
  min_stock: ['min_stock', 'minstock', 'min', 'threshold', 'alert', 'الحد الأدنى', 'الحد الادنى', 'حد التنبيه'],
  updated: ['updated', 'updatedat', 'updated_at', 'last_updated_legacy', 'lastupdated'],
});

function pickAliasedValue(rawObj, canonicalKey) {
  const aliases = FIELD_ALIASES[canonicalKey] || [];
  const entries = Object.entries(rawObj || {});
  const lowerMap = new Map();
  for (const [k, v] of entries) {
    lowerMap.set(stripBom(String(k)).trim().toLowerCase(), v);
  }
  for (const alias of aliases) {
    const val = lowerMap.get(alias.toLowerCase());
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return val;
    }
  }
  return undefined;
}

function normalizeImportObject(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') return null;

  const rawName = pickAliasedValue(rawObj, 'name');
  const name = rawName !== undefined ? String(rawName).trim() : '';
  if (!name) return null;

  const rawRecordId = pickAliasedValue(rawObj, 'recordId');
  const rawLegacyId = pickAliasedValue(rawObj, 'legacy_id');
  const rawCategory = pickAliasedValue(rawObj, 'category');
  const rawQuantity = pickAliasedValue(rawObj, 'quantity');
  const rawMinStock = pickAliasedValue(rawObj, 'min_stock');
  const rawUpdated = pickAliasedValue(rawObj, 'updated');

  return {
    recordId: rawRecordId !== undefined ? String(rawRecordId).trim() : '',
    legacy_id: rawLegacyId !== undefined ? String(rawLegacyId).trim() : '',
    name,
    category: rawCategory !== undefined ? String(rawCategory).trim() : '',
    quantity: toNonNegativeInt(rawQuantity, 0),
    min_stock: rawMinStock !== undefined ? toNonNegativeInt(rawMinStock, DEFAULT_MIN_STOCK) : DEFAULT_MIN_STOCK,
    updated: rawUpdated !== undefined ? String(rawUpdated).trim() : '',
  };
}

/**
 * Parse PocketBase export payloads from JSON (array, `{ items: [...] }`, single object) or CSV text.
 * @param {string | Array<Record<string, any>> | Record<string, any>} input
 * @returns {{ records: Array<Record<string, any>>, skippedCount: number, format: 'json' | 'csv' | 'empty' }}
 */
function parseInventoryImportPayload(input) {
  if (input === undefined || input === null) {
    return { records: [], skippedCount: 0, format: 'empty' };
  }

  let parsedItems = null;
  let format = 'json';

  if (Array.isArray(input)) {
    parsedItems = input;
  } else if (typeof input === 'object') {
    if (Array.isArray(input.items)) {
      parsedItems = input.items;
    } else if (Array.isArray(input.records)) {
      parsedItems = input.records;
    } else if (input.name !== undefined || input.itemName !== undefined || input['الاسم'] !== undefined) {
      parsedItems = [input];
    } else {
      return { records: [], skippedCount: 0, format: 'empty' };
    }
  } else if (typeof input === 'string') {
    const trimmed = stripBom(input).trim();
    if (!trimmed) {
      return { records: [], skippedCount: 0, format: 'empty' };
    }

    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const json = JSON.parse(trimmed);
        return parseInventoryImportPayload(json);
      } catch (_err) {
        // Fall through to CSV attempt only if it clearly isn't valid JSON
        throw new SyntaxError('صيغة JSON غير صالحة، يرجى التحقق من الملف أو النص المنسوخ');
      }
    }

    format = 'csv';
    const rows = parseCsvRows(trimmed);
    if (rows.length < 2) {
      return { records: [], skippedCount: 0, format: 'csv' };
    }
    const headers = rows[0].map((h) => stripBom(String(h)).trim());
    parsedItems = rows.slice(1).map((cols) => {
      const obj = {};
      for (let i = 0; i < headers.length; i++) {
        obj[headers[i]] = cols[i] !== undefined ? cols[i].trim() : '';
      }
      return obj;
    });
  } else {
    return { records: [], skippedCount: 0, format: 'empty' };
  }

  const records = [];
  let skippedCount = 0;

  for (const raw of parsedItems) {
    const normalized = normalizeImportObject(raw);
    if (normalized) {
      records.push(normalized);
    } else {
      skippedCount++;
    }
  }

  return { records, skippedCount, format };
}

/**
 * Atomically adjust an inventory item's quantity in MongoDB while clamping at 0.
 * Returns pre-update and post-update counts plus `actualDeducted` for safe reservation accounting.
 * @param {import('mongodb').Collection} inventoryCollection
 * @param {string | ObjectId} recordId
 * @param {number} delta
 * @returns {Promise<{ found: boolean, previousStock: number, newStock: number, actualDeducted: number, item: Record<string, any> | null }>}
 */
async function adjustInventoryQuantityAtomic(inventoryCollection, recordId, delta) {
  const safeDelta = Math.round(Number(delta) || 0);
  const now = new Date();
  const nowIso = now.toISOString();

  const beforeDoc = await inventoryCollection.findOneAndUpdate(
    buildInventoryIdFilter(recordId),
    [
      {
        $set: {
          quantity: {
            $max: [
              0,
              {
                $add: [{ $ifNull: ['$quantity', 0] }, safeDelta],
              },
            ],
          },
          last_updated_legacy: nowIso,
          updatedAt: now,
        },
      },
    ],
    { returnDocument: 'before' }
  );

  if (!beforeDoc) {
    return {
      found: false,
      previousStock: 0,
      newStock: 0,
      actualDeducted: 0,
      item: null,
    };
  }

  const previousStock = toNonNegativeInt(beforeDoc.quantity, 0);
  const newStock = Math.max(0, previousStock + safeDelta);
  const actualDeducted = safeDelta < 0 ? Math.max(0, previousStock - newStock) : 0;

  const updatedDoc = {
    ...beforeDoc,
    quantity: newStock,
    last_updated_legacy: nowIso,
    updatedAt: now,
  };

  return {
    found: true,
    previousStock,
    newStock,
    actualDeducted,
    item: normalizeInventoryRecord(updatedDoc),
  };
}

/**
 * Lazily and idempotently seed `emenu2.inventory` from Shop 2 products where `hasStorage !== false`.
 * Preserves existing `inventoryLink.recordId` and `legacyId` values so historical stock reservations stay linked.
 */
async function ensureInventorySeededFromProducts({
  inventoryCollection,
  productsCollection,
  normalizeArabicText,
}) {
  if (!inventoryCollection || !productsCollection) {
    return { totalProducts: 0, alreadyLinked: 0, newlyMatched: 0, newlyCreated: 0 };
  }

  const existingDocs = await inventoryCollection.find({}).toArray();
  const byRecordId = new Map();
  const byExactName = new Map();
  const byNormName = new Map();

  let maxLegacyId = 0;
  for (const doc of existingDocs) {
    const idStr = doc.recordId ? String(doc.recordId) : String(doc._id);
    byRecordId.set(idStr, doc);
    if (doc.name) {
      const exact = doc.name.trim();
      if (exact && !byExactName.has(exact)) byExactName.set(exact, doc);
      const norm = doc.normalizedName || normalizeArabicText(exact);
      if (norm && !byNormName.has(norm)) byNormName.set(norm, doc);
    }
    const parsed = parseInt(doc.legacy_id, 10);
    if (Number.isInteger(parsed) && parsed > maxLegacyId) maxLegacyId = parsed;
  }

  const products = await productsCollection.find({ hasStorage: { $ne: false } }).toArray();
  let alreadyLinked = 0;
  let newlyMatched = 0;
  let newlyCreated = 0;

  const now = new Date();
  const nowIso = now.toISOString();

  for (const product of products) {
    const prodName = String(product?.name || '').trim();
    if (!prodName) continue;
    const normName = normalizeArabicText(prodName);
    const category = String(product?.category || 'عام').trim();
    const existingLinkId = product?.inventoryLink?.recordId
      ? String(product.inventoryLink.recordId).trim()
      : '';

    // 1. Existing link already backed by an inventory doc
    if (existingLinkId && byRecordId.has(existingLinkId)) {
      alreadyLinked++;
      continue;
    }

    // 2. Existing PocketBase link missing from MongoDB -> preserve exact recordId & legacyId
    if (existingLinkId) {
      const legacyId = String(product.inventoryLink.legacyId || '').trim() || String(++maxLegacyId);
      const parsedLegacy = parseInt(legacyId, 10);
      if (Number.isInteger(parsedLegacy) && parsedLegacy > maxLegacyId) {
        maxLegacyId = parsedLegacy;
      }

      const seedDoc = {
        recordId: existingLinkId,
        legacy_id: legacyId,
        name: prodName,
        normalizedName: normName,
        category,
        quantity: 0,
        min_stock: DEFAULT_MIN_STOCK,
        last_updated_legacy: nowIso,
        createdAt: now,
        updatedAt: now,
      };

      await inventoryCollection.updateOne(
        { recordId: existingLinkId },
        { $setOnInsert: seedDoc },
        { upsert: true }
      );

      byRecordId.set(existingLinkId, seedDoc);
      if (!byExactName.has(prodName)) byExactName.set(prodName, seedDoc);
      if (normName && !byNormName.has(normName)) byNormName.set(normName, seedDoc);
      newlyCreated++;
      continue;
    }

    // 3. Unlinked product matching an existing inventory doc by exact or normalized Arabic name
    const matchedDoc = byExactName.get(prodName) || (normName ? byNormName.get(normName) : null);
    if (matchedDoc) {
      const recId = matchedDoc.recordId ? String(matchedDoc.recordId) : String(matchedDoc._id);
      const linkDoc = {
        recordId: recId,
        legacyId: matchedDoc.legacy_id ? String(matchedDoc.legacy_id) : '',
        itemName: matchedDoc.name || prodName,
        conversionFactor: 1,
      };
      await productsCollection.updateOne(
        { _id: product._id },
        { $set: { inventoryLink: linkDoc } }
      );
      newlyMatched++;
      continue;
    }

    // 4. Create new inventory doc and link product
    const newObjectId = new ObjectId();
    const recordId = newObjectId.toString();
    const legacyId = String(++maxLegacyId);
    const newDoc = {
      _id: newObjectId,
      recordId,
      legacy_id: legacyId,
      name: prodName,
      normalizedName: normName,
      category,
      quantity: 0,
      min_stock: DEFAULT_MIN_STOCK,
      last_updated_legacy: nowIso,
      createdAt: now,
      updatedAt: now,
    };

    await inventoryCollection.insertOne(newDoc);
    byRecordId.set(recordId, newDoc);
    if (!byExactName.has(prodName)) byExactName.set(prodName, newDoc);
    if (normName && !byNormName.has(normName)) byNormName.set(normName, newDoc);

    const linkDoc = {
      recordId,
      legacyId,
      itemName: prodName,
      conversionFactor: 1,
    };
    await productsCollection.updateOne(
      { _id: product._id },
      { $set: { inventoryLink: linkDoc } }
    );
    newlyCreated++;
  }

  return {
    totalProducts: products.length,
    alreadyLinked,
    newlyMatched,
    newlyCreated,
  };
}

/**
 * Upsert imported PocketBase/CSV/JSON inventory records into `emenu2.inventory`
 * and reconcile `emenu2.products.inventoryLink`.
 */
async function upsertImportedInventoryRecords({
  inventoryCollection,
  productsCollection,
  records,
  normalizeArabicText,
}) {
  if (!inventoryCollection) {
    throw new Error('inventoryCollection is required');
  }

  const inputRecords = Array.isArray(records) ? records : [];
  const existingDocs = await inventoryCollection.find({}).toArray();

  const byRecordId = new Map();
  const byExactName = new Map();
  const byNormName = new Map();

  let maxLegacyId = 0;
  for (const doc of existingDocs) {
    const idStr = doc.recordId ? String(doc.recordId) : String(doc._id);
    byRecordId.set(idStr, doc);
    if (doc.name) {
      const exact = doc.name.trim();
      if (exact && !byExactName.has(exact)) byExactName.set(exact, doc);
      const norm = doc.normalizedName || normalizeArabicText(exact);
      if (norm && !byNormName.has(norm)) byNormName.set(norm, doc);
    }
    const parsed = parseInt(doc.legacy_id, 10);
    if (Number.isInteger(parsed) && parsed > maxLegacyId) maxLegacyId = parsed;
  }

  let created = 0;
  let updated = 0;
  const now = new Date();
  const nowIso = now.toISOString();

  for (const rec of inputRecords) {
    const name = String(rec?.name || '').trim();
    if (!name) continue;
    const normName = normalizeArabicText(name);
    const importedId = rec.recordId ? String(rec.recordId).trim() : '';

    const matched =
      (importedId && byRecordId.get(importedId)) ||
      byExactName.get(name) ||
      (normName && byNormName.get(normName)) ||
      null;

    if (matched) {
      const targetRecordId = matched.recordId ? String(matched.recordId) : String(matched._id);
      const nextLegacyId = rec.legacy_id ? String(rec.legacy_id).trim() : (matched.legacy_id || '');
      const parsedLegacy = parseInt(nextLegacyId, 10);
      if (Number.isInteger(parsedLegacy) && parsedLegacy > maxLegacyId) maxLegacyId = parsedLegacy;

      const updateFields = {
        recordId: targetRecordId,
        name,
        normalizedName: normName,
        category: rec.category !== undefined && rec.category !== '' ? String(rec.category).trim() : (matched.category || ''),
        quantity: toNonNegativeInt(rec.quantity, 0),
        min_stock: typeof rec.min_stock === 'number' && Number.isFinite(rec.min_stock)
          ? Math.max(0, Math.round(rec.min_stock))
          : (typeof matched.min_stock === 'number' ? matched.min_stock : DEFAULT_MIN_STOCK),
        last_updated_legacy: rec.updated || nowIso,
        updatedAt: now,
      };
      if (nextLegacyId) updateFields.legacy_id = nextLegacyId;

      await inventoryCollection.updateOne(
        { _id: matched._id },
        { $set: updateFields }
      );

      const merged = { ...matched, ...updateFields };
      byRecordId.set(targetRecordId, merged);
      byExactName.set(name, merged);
      if (normName) byNormName.set(normName, merged);
      updated++;
    } else {
      const newObjectId = new ObjectId();
      const targetRecordId = importedId || newObjectId.toString();
      let legacyId = rec.legacy_id ? String(rec.legacy_id).trim() : '';
      if (!legacyId) {
        legacyId = String(++maxLegacyId);
      } else {
        const parsedLegacy = parseInt(legacyId, 10);
        if (Number.isInteger(parsedLegacy) && parsedLegacy > maxLegacyId) maxLegacyId = parsedLegacy;
      }

      const newDoc = {
        _id: newObjectId,
        recordId: targetRecordId,
        legacy_id: legacyId,
        name,
        normalizedName: normName,
        category: rec.category ? String(rec.category).trim() : 'عام',
        quantity: toNonNegativeInt(rec.quantity, 0),
        min_stock: typeof rec.min_stock === 'number' && Number.isFinite(rec.min_stock)
          ? Math.max(0, Math.round(rec.min_stock))
          : DEFAULT_MIN_STOCK,
        last_updated_legacy: rec.updated || nowIso,
        createdAt: now,
        updatedAt: now,
      };

      await inventoryCollection.insertOne(newDoc);
      byRecordId.set(targetRecordId, newDoc);
      byExactName.set(name, newDoc);
      if (normName) byNormName.set(normName, newDoc);
      created++;
    }
  }

  let linkedProducts = 0;
  if (productsCollection) {
    const products = await productsCollection.find({ hasStorage: { $ne: false } }).toArray();
    for (const product of products) {
      const prodName = String(product?.name || '').trim();
      const normProd = normalizeArabicText(prodName);
      const currentLinkId = product?.inventoryLink?.recordId
        ? String(product.inventoryLink.recordId).trim()
        : '';

      if (currentLinkId && byRecordId.has(currentLinkId)) {
        const invDoc = byRecordId.get(currentLinkId);
        const expectedName = invDoc.name || prodName;
        const expectedLegacy = invDoc.legacy_id ? String(invDoc.legacy_id) : '';
        if (
          product.inventoryLink.itemName !== expectedName ||
          (product.inventoryLink.legacyId || '') !== expectedLegacy
        ) {
          await productsCollection.updateOne(
            { _id: product._id },
            {
              $set: {
                'inventoryLink.itemName': expectedName,
                'inventoryLink.legacyId': expectedLegacy,
              },
            }
          );
          linkedProducts++;
        }
        continue;
      }

      const matched = byExactName.get(prodName) || (normProd ? byNormName.get(normProd) : null);
      if (matched) {
        const targetRecordId = matched.recordId ? String(matched.recordId) : String(matched._id);
        await productsCollection.updateOne(
          { _id: product._id },
          {
            $set: {
              inventoryLink: {
                recordId: targetRecordId,
                legacyId: matched.legacy_id ? String(matched.legacy_id) : '',
                itemName: matched.name || prodName,
                conversionFactor: Number(product?.inventoryLink?.conversionFactor) > 0
                  ? Number(product.inventoryLink.conversionFactor)
                  : 1,
              },
            },
          }
        );
        linkedProducts++;
      }
    }
  }

  return {
    imported: created + updated,
    created,
    updated,
    linkedProducts,
  };
}

module.exports = {
  DEFAULT_MIN_STOCK,
  normalizeInventoryRecord,
  buildInventoryIdFilter,
  computeNextLegacyId,
  parseCsvRows,
  parseInventoryImportPayload,
  adjustInventoryQuantityAtomic,
  ensureInventorySeededFromProducts,
  upsertImportedInventoryRecords,
};
