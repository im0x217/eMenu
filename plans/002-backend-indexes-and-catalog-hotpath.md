# 002: Add Missing MongoDB Indexes & Remove Catalog S3 `console.log` Spam

- **Base Commit:** `91a11d1`
- **Status:** `DONE` <!-- TODO | IN_PROGRESS | DONE | BLOCKED | STALE -->
- **Category:** `performance`
- **Impact / Effort / Risk:** `High` / `S` / `Low`
- **Depends On:** `None`
- **Issue:** `None`

---

## Context & Why This Matters
Hot backend endpoints currently pay unnecessary CPU, I/O, and MongoDB collection-scan penalties:
1. Five collections queried on every Admin load and catalog request lack matching indexes in `server.js:7163-7222` (`payments`, `customers`, `favorites`, `products`/`products2`, and `employee_transactions`), forcing `COLLSCAN` and in-memory `SORT` stages as data grows.
2. Both storefront and admin catalog endpoints (`GET /api/products` and `GET /api/shop2/products`) wrap synchronous `getDisplayImage(product)` inside `await Promise.all(products.map(async ...))` and synchronously execute `console.log("[S3 IMAGE] Using direct URL for:", product.name)` for every S3-backed product on every single request.

## Current State (Verified Excerpts)
> All excerpts below were read directly from the repository at `91a11d1`.

### `server.js:1621-1637` (`GET /api/products`)
```js
      .sort({ name: 1 })
      .toArray();
    
    // Handle missing images - S3 images are public and directly accessible
    const productsWithUrls = await Promise.all(products.map(async (product) => {
      const imageData = getDisplayImage(product);
      
      // If it's S3, the URL is directly accessible (public-read ACL)
      if (product.img && product.img.includes('amazonaws.com')) {
        console.log("[S3 IMAGE] Using direct URL for:", product.name);
        imageData.imgSigned = product.img;  // No signing needed, images are public
      }
      
      return { ...product, ...imageData };
    }));
    
    res.json(productsWithUrls);
```

### `server.js:2237-2253` (`GET /api/shop2/products`)
```js
      .sort({ name: 1 })
      .toArray();
    
    // Handle missing images - S3 images are public and directly accessible
    const productsWithUrls = await Promise.all(products.map(async (product) => {
      const imageData = getDisplayImage(product);
      
      // If it's S3, the URL is directly accessible (public-read ACL)
      if (product.img && product.img.includes('amazonaws.com')) {
        console.log("[S3 IMAGE] Using direct URL for:", product.name);
        imageData.imgSigned = product.img;  // No signing needed, images are public
      }
      
      return { ...product, ...imageData };
    }));
    
    res.json(productsWithUrls);
```

### `server.js:7162-7222` (Index initialization)
```js
    // Product, category & tag indexes (compound category+subCategory covers single-field category queries)
    safeIndex(productsCollection, { category: 1, subCategory: 1 });
    safeIndex(productsCollection, { tags: 1 });
    safeIndex(categoriesCollection, { name: 1 }, { unique: true });
    safeIndex(tagsCollection, { name: 1 }, { unique: true });
    safeIndex(productsCollection2, { category: 1, subCategory: 1 });
    safeIndex(productsCollection2, { tags: 1 });
    safeIndex(categoriesCollection2, { name: 1 }, { unique: true });
    safeIndex(tagsCollection2, { name: 1 }, { unique: true });

    // Customer & favorites indexes
    safeIndex(customersCollection, { phone: 1 }, { unique: true });
    safeIndex(customersCollection, { outstandingBalance: -1 });
    safeIndex(favoritesCollection, { phone: 1, productId: 1, shop: 1 }, { unique: true });
...
    safeIndex(employeeTransactionsCollection, { monthKey: 1, branch: 1, createdAt: -1 });
    safeIndex(employeeTransactionsCollection, { txNumber: 1 });
    safeIndex(backupsCollection, { createdAt: -1 });
...
    // Payment collection indexes
    safeIndex(paymentsCollection, { customerPhone: 1, createdAt: -1 });
    safeIndex(paymentsCollection, { createdAt: -1 });
    safeIndex(paymentsCollection, { "distributedTo.orderId": 1 });
```

## Repo Conventions to Match
Follow the existing `safeIndex(collection, keys, options)` pattern in `server.js:7160-7222` (which safely ignores index conflicts/creation warnings without crashing startup) and structured domain helpers (`src/domain/`, `src/infra/logger.js`) tested via `node --test tests/*.test.js`.

## Scope & Hard Boundaries
- **In scope (may edit/create):**
  - `server.js` (index block around `7162-7222` and catalog mapping at `1625-1635`, `2241-2251`)
  - `src/domain/catalog.js` (or small exported helper tested by unit tests if extracted cleanly)
  - `tests/catalog-and-indexes.test.js` (new unit test file)
- **Out of scope (do NOT touch):**
  - Order/analytics query refactors (handled in a separate Wave 2 `effectiveDate` + pagination plan), auth, PocketBase sync logic, or frontend files.

## Step-by-Step Implementation

1. **Add missing MongoDB indexes** in `server.js:7163-7222`:
   - Under products indexes (`7163-7170`):
     - `safeIndex(productsCollection, { name: 1 });`
     - `safeIndex(productsCollection2, { name: 1 });`
     - `safeIndex(productsCollection2, { "inventoryLink.recordId": 1 }, { partialFilterExpression: { "inventoryLink.recordId": { $exists: true } } });`
   - Under customer & favorites indexes (`7173-7175`):
     - `safeIndex(customersCollection, { lastActive: -1, createdAt: -1 });`
     - `safeIndex(favoritesCollection, { shop: 1, productId: 1 });`
   - Under employee transaction indexes (`7209`):
     - `safeIndex(employeeTransactionsCollection, { monthKey: 1, branch: 1, date: -1, createdAt: -1 });`
   - Under payment indexes (`7219-7221`):
     - `safeIndex(paymentsCollection, { shop: 1, createdAt: -1 });`
   - **Verify:** `node --check server.js` exits `0`.

2. **Eliminate per-product `console.log` spam and async `Promise.all` wrapper** in `server.js:1625-1635` and `2241-2251`:
   - Extract a tiny synchronous helper (either local in `server.js` or exported from `src/domain/catalog.js`):
     ```js
     function attachDisplayImages(products, getDisplayImage) {
       return products.map((product) => {
         const imageData = getDisplayImage(product);
         if (product.img && product.img.includes('amazonaws.com')) {
           imageData.imgSigned = product.img;
         }
         return { ...product, ...imageData };
       });
     }
     ```
   - Use `const productsWithUrls = attachDisplayImages(products, getDisplayImage);` in both `GET /api/products` and `GET /api/shop2/products`.
   - **Verify:** Search `server.js` for `[S3 IMAGE]` → `0` matches.

3. **Add unit tests** in `tests/catalog-and-indexes.test.js`:
   - Verify `attachDisplayImages` sets `imgSigned` for `amazonaws.com` URLs, preserves non-S3 fallback fields from `getDisplayImage`, returns synchronously, and produces zero `console.log` calls.
   - **Verify:** `npm test` → exits `0`.

## Test Plan
- **File:** `tests/catalog-and-indexes.test.js` (mirroring `node:test` + `node:assert/strict` style in `tests/pricing.test.js`).
- **Cases to cover:**
  1. `attachDisplayImages` maps S3 and non-S3 products synchronously with zero `console.log` output.
  2. `attachDisplayImages` handles empty arrays and missing `img` fields safely.

## Machine-Checkable Done Criteria
- `node --check server.js` → exits `0`.
- `npm test` → exits `0` (all existing 37 tests + new catalog test pass, 0 skipped).
- Search for `\[S3 IMAGE\]` in `server.js` → `0` matches.

## Escape Hatches (STOP Conditions)
STOP immediately, do NOT improvise, and report back as `BLOCKED` if:
- `getDisplayImage` in `server.js` is discovered to return a Promise anywhere in the file (check its definition before switching away from `await Promise.all`).
- Existing MongoDB index names/options conflict in `safeIndex` (note `safeIndex` catches errors, so inspect `safeIndex` implementation around `7150-7161` first).

## Maintenance Note
- **Future interactions:** The new `{ shop: 1, createdAt: -1 }` and `{ lastActive: -1, createdAt: -1 }` indexes are prerequisites for server-paginated Admin orders/customers/payments endpoints in Wave 2.
- **Watch in review:** Ensure `partialFilterExpression` syntax on `productsCollection2` is supported on the live MongoDB 6 server and matches queries at `server.js:3470-3473` and `4198-4200`.
