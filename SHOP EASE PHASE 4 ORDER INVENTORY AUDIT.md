# ShopEase Phase 4 Order and Inventory Audit

**Verification date:** 2026-12-28

**Scope:** COD order creation, idempotency, inventory deduction/restoration, cancellation, address ownership, totals, frontend checkout/confirmation, and real test evidence.

## Executive result

**Status: PARTIALLY VERIFIED / HOLD FOR LIVE ATLAS AND BROWSER TESTING**

The implementation has strong isolated verification and suitable rollback patterns, but concurrency, transaction behavior, and exact cart/checkout behavior require live MongoDB Atlas and browser testing.

## 1. Last-unit concurrent purchase

**Status: FIXED AND VERIFIED in isolated fallback simulation**

- Stock deduction uses:
  - `backend/services/orderService.js:106-108`
  - `Product.updateOne({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })`
- This conditional update prevents either request from decrementing below zero.
- Test `two users cannot purchase the final stock unit simultaneously` verifies one order and stock 0 in the isolated unit mock.
- Test `concurrent duplicate submissions produce one order and one stock decrement` verifies repeated same-key submissions.

**Not verified:** Real concurrent HTTP requests against a live Atlas/replica-set database. Isolation, write acknowledgment, and network timing must be tested on the deployed topology.

## 2. MongoDB transaction behavior

**Status: SOURCE VERIFIED; LIVE ATLAS NOT VERIFIED**

- `supportsTransactions()` detects replica-set or Atlas topology in `backend/services/orderService.js:70-73`.
- On supported topology, order creation uses `mongoose.startSession()` and `session.withTransaction()`.
- Stock, order insert, and transaction-scoped operations are rolled back together if the transaction aborts.
- Standalone mode executes a conditional stock update and order insert with explicit rollback.

**Not verified:** Actual Atlas replica-set transaction execution, commit/abort timing, network failure behavior, and transaction retry behavior.

## 3. Standalone fallback behavior

**Status: FIXED AND VERIFIED with isolated failure tests**

- `backend/services/orderService.js:95-129` reserves stock only through `stock: { $gte: quantity }`.
- Failed order insertion restores reserved quantities.
- `outcome lookup failure after insertion restores reserved stock` verifies rollback after an outcome lookup failure.
- Repeated same-key requests return the existing order instead of creating/decrementing again.

Verified improvement:

- Cart clearing happens outside `placeOrder()` in `backend/controllers/orderController.js`, but now catches its own failure.
- A cart-clearing exception is logged and does not hide the successful COD order.
- Test `cart clear failure does not hide a successfully created COD order` verifies `201` with the order committed.

Remaining reconciliation risk:

- A stale cart may remain in MongoDB after a clear failure. Add a frontend refresh or server reconciliation retry.

## 4. Failure simulation

**Isolated tests cover**

- Invalid item quantity
- Incomplete address
- Insufficient stock
- Changed expected total
- Duplicate idempotency fingerprint mismatch
- Order insert failure
- Outcome lookup failure after reservation
- Concurrent duplicate submissions
- Last-stock competition

**Not verified**

- Process crash after stock reservation
- Process crash after order insert before cart clear
- MongoDB network partition during stock update
- MongoDB network partition during outcome lookup
- Transaction commit ambiguity

## 5. Duplicate checkout and idempotency

**Status: FIXED AND VERIFIED in isolated tests**

- `backend/services/orderService.js:20-23` builds the order ID from the authenticated user and idempotency key.
- The ID is a SHA-256-derived 24-character value.
- `backend/services/orderService.js:75-80` stores a fingerprint of normalized items, address and payment method.
- Reusing the same key with different content returns `409`.
- Reusing the same key with same content returns the existing order.
- Test `same idempotency key is isolated between users` verifies two users do not share an order ID.

**Remaining live risk:** Idempotency key collision over 24 hexadecimal characters is not practically likely, but it is only 96 bits. Production load should monitor duplicate-ID errors and never allow a public key to map to another user's order.

## 6. Cancellation and stock restoration

**Status: FIXED AND VERIFIED in isolated tests**

- `stockRestored` is stored in `backend/models/Order.js:11`.
- `backend/services/orderStatusService.js:22-61` claims restoration once, restores items, updates status, and rolls back fallback restoration if cancellation status cannot complete.
- Repeated cancellation is rejected because the order status is already Cancelled.
- Test `cancellation restores stock once and repeated cancellation does not restore twice` verifies one restoration.

**Not verified:** Live Atlas cancellation transaction behavior and failure at a specific step in a replica-set transaction.

## 7. Trusted totals

**Status: FIXED AND VERIFIED for database-price totals**

- `backend/services/orderService.js:45-68` reads Product records and calculates:
  - subtotal
  - delivery charge
  - final total
- Frontend `expectedTotal` is only an expected-value comparison.
- A manipulated expected total does not alter the order total.
- Product `price` is read from MongoDB.
- Test `delivery threshold and database prices determine totals` verifies database-price totals.

**Discount behavior:** Existing Product fields support `originalPrice` and `discountPercent`, but `quoteOrder()` uses `product.price` only and does not recalculate discounts from `originalPrice` or `discountPercent`. Treat `price` as the authoritative current sale price until a separate discount schema/policy is established.

## 8. Old orders and product compatibility

**Status: FIXED AND VERIFIED at source/schema level**

- Old products without `status` are treated as visible because quote only rejects `Draft` or `Archived`.
- Old products without `images` retain the legacy `image` field.
- Old orders remain compatible with the existing item/address schemas.
- `stockRestored` defaults to false and is hidden from public responses.
- Public order response removes request fingerprint and creation attempt fields.

**Not verified:** Migration of old product status fields or real existing Atlas records.

## 9. Frontend checkout and confirmation

**Status: SOURCE-VERIFIED; BROWSER NOT VERIFIED**

- `frontend/src/components/Checkout.jsx`:
  - loads saved addresses
  - validates selection
  - obtains a quoted database total
  - sends COD and address ID
  - creates stable idempotency-key state
  - calls the backend order endpoint
  - navigates by returned order ID
- `frontend/src/components/OrderConfirmation.jsx` loads actual order details and displays COD/Pending/total/address/items.
- `frontend/src/services/useOrderDetails.js` finds the order from the user's order-history response.

**Not verified:** Real Vercel/Render browser cookies, CSRF headers, refresh behavior, network failure, and confirmation navigation in a live browser.

## 10. Cart clearing

**Status: FIXED AND VERIFIED for response semantics**

- `backend/controllers/orderController.js` clears cart after `placeOrder()` succeeds.
- Cart clear failures are caught and logged; they do not hide or downgrade the committed order.
- Frontend `clearSelectedItems()` removes selected items from local state.
- Test `cart clear failure does not hide a successfully created COD order` verifies `201`.

Remaining reconciliation risk:

- Stale cart items may remain after a database clear failure until the next reload or retry.

## Test evidence

Backend command:

```text
cd backend
npm test
```

Current result:

- 73 tests passed
- 0 failed
- 0 browser tests
- 0 live Atlas tests
- 0 live Google/Cloudinary tests

Frontend:

- Build passed
- Lint passed

## Live infrastructure verification required

1. Start MongoDB Atlas with a real replica-set transaction topology.
2. Run concurrent HTTP purchases for one stock unit.
3. Kill and restart a backend process during transaction phases.
4. Simulate order insert success followed by cart-clear failure.
5. Simulate stock update success followed by order insert failure.
6. Verify duplicate key behavior across two users and across repeated requests.
7. Verify cancellation in real Atlas under concurrent status updates.
8. Verify browser cookie/CSRF behavior on Vercel and Render.
9. Verify payment-status and confirmation refresh behavior.
10. Verify cart clearing and stale-cart reconciliation in the browser.

## Final verdict

**Phase 4 order/inventory implementation: VERIFIED in isolated code and tests, but NOT fully verified for production concurrency or live browser behavior.**
