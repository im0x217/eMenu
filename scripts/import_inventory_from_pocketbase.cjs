'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');
const { normalizeArabicText } = require('../src/domain/phone');
const {
  parseInventoryImportPayload,
  upsertImportedInventoryRecords,
} = require('../src/domain/inventory');
const { DEFAULT_POCKETBASE_URL } = require('../src/config/env');

function parseArgs(argv) {
  const args = { file: '', sqlite: '', url: '', exportJson: '' };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--file' && argv[i + 1]) {
      args.file = argv[++i];
    } else if (token === '--sqlite' && argv[i + 1]) {
      args.sqlite = argv[++i];
    } else if (token === '--url' && argv[i + 1]) {
      args.url = argv[++i];
    } else if (token === '--export-json' && argv[i + 1]) {
      args.exportJson = argv[++i];
    }
  }
  return args;
}

function readFromSqlite(sqlitePath) {
  const resolved = path.resolve(sqlitePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`SQLite file not found: ${resolved}`);
  }

  let DatabaseSync;
  try {
    ({ DatabaseSync } = require('node:sqlite'));
  } catch (_err) {
    throw new Error(
      'This Node.js version does not include built-in "node:sqlite". ' +
      'Upgrade to Node 22.5+ (or export the "inventory" table from data.db to CSV/JSON using DB Browser for SQLite or sqlite3, then rerun with --file <export.csv|export.json>).'
    );
  }

  const db = new DatabaseSync(resolved, { readOnly: true });
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'inventory'")
      .all();
    if (!tables || tables.length === 0) {
      throw new Error('Table "inventory" was not found inside the supplied SQLite database.');
    }
    const rows = db.prepare('SELECT * FROM inventory').all();
    return rows;
  } finally {
    db.close();
  }
}

async function readFromPocketBaseUrl(baseUrl) {
  const cleanBase = String(baseUrl || DEFAULT_POCKETBASE_URL).trim().replace(/\/+$/, '');
  const endpoint = `${cleanBase}/api/collections/inventory/records?perPage=500`;
  const res = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`PocketBase GET failed with HTTP ${res.status} (${cleanBase})`);
  }
  return res.text();
}

function printUsage() {
  console.log('Usage:');
  console.log('  node scripts/import_inventory_from_pocketbase.cjs --file <path.json|path.csv>');
  console.log('  node scripts/import_inventory_from_pocketbase.cjs --sqlite <path/to/pb_data/data.db>');
  console.log('  node scripts/import_inventory_from_pocketbase.cjs --url <https://your-pocketbase-host>');
  console.log('Options:');
  console.log('  --export-json <out.json>   Export parsed records to a JSON file without requiring MONGO_URI');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const modeCount = [args.file, args.sqlite, args.url].filter(Boolean).length;

  if (modeCount !== 1) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  let rawInput;
  if (args.file) {
    const resolved = path.resolve(args.file);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Input file not found: ${resolved}`);
    }
    rawInput = fs.readFileSync(resolved, 'utf8');
  } else if (args.sqlite) {
    rawInput = readFromSqlite(args.sqlite);
  } else {
    rawInput = await readFromPocketBaseUrl(args.url);
  }

  const parsed = parseInventoryImportPayload(rawInput);
  if (!parsed.records || parsed.records.length === 0) {
    console.log('No valid inventory records found in input. Nothing imported.');
    process.exitCode = 1;
    return;
  }

  console.log(
    `Parsed ${parsed.records.length} record(s) (format: ${parsed.format}, skipped: ${parsed.skippedCount}).`
  );

  if (args.exportJson) {
    const outPath = path.resolve(args.exportJson);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const payload = {
      items: parsed.records.map((r) => ({
        id: r.recordId,
        legacy_id: r.legacy_id,
        name: r.name,
        category: r.category,
        quantity: r.quantity,
        min_stock: r.min_stock,
        last_updated_legacy: r.updated,
      })),
    };
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
    console.log(`Exported ${payload.items.length} record(s) to ${outPath}`);
    return;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is required in environment (.env) to import into MongoDB.');
  }

  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
    const db2 = client.db('emenu2');
    const inventoryCollection = db2.collection('inventory');
    const productsCollection = db2.collection('products');

    await inventoryCollection.createIndex({ recordId: 1 }, { unique: true });

    const summary = await upsertImportedInventoryRecords({
      inventoryCollection,
      productsCollection,
      records: parsed.records,
      normalizeArabicText,
    });

    console.log('Import complete:', {
      imported: summary.imported,
      created: summary.created,
      updated: summary.updated,
      linkedProducts: summary.linkedProducts,
      skipped: parsed.skippedCount,
    });
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Import failed:', err.message);
  process.exitCode = 1;
});
