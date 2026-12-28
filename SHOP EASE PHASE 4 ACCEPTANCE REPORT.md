# ShopEase Phase 4 Acceptance Report

## Summary

- Phase 4 implementation status: substantially complete
- Cash on Delivery remains the only payment method
- Backend tests: 73 passed, 0 failed
- Frontend build: passed
- Frontend lint: passed
- No production data or migrations were modified

## Phase 4 checkout bug resolved

- Added `Idempotency-Key` to backend CORS allowed headers.
- Added frontend validation and fallback generation for the checkout request key.
- Added CORS preflight and key-format isolation tests.

## Existing functionality

- JWT/CSRF authentication and tokenVersion invalidation
- Product catalogue, category browsing and reviews
- Profile and address management
- Seller and admin role middleware
- Idempotent COD order creation
- Existing order status lifecycle
- Cart and wishlist browser/server synchronization

## Phase 4 implementation

### Cart

- Authenticated cart operations use `req.user._id`.
- Cart GET recalculates current product names, prices, images and stock.
- Deleted, draft and archived products are removed from returned cart data.
- Cart POST/PATCH validate product IDs and quantity/stock.
- Cart delete removes individual items.
- Cart clear removes all items.
- Stale cart entries are cleaned when the cart is loaded.

### Wishlist

- Wishlist operations are owner-scoped.
- Add, remove and bulk update operations prevent duplicates.
- Wishlist GET hides deleted or unpublished products.
- Wishlist-to-cart validates stock and removes the wishlist entry.

### Checkout

- Checkout uses the existing COD order API.
- Address ID must belong to the authenticated user's profile.
- Order address is stored as an immutable shipping-address snapshot.
- Checkout sends the idempotency key and expected total.
- Only COD is available.

### Order creation

- Orders use database product prices and quantities.
- Shipping uses the existing threshold rule.
- Payment method is COD.
- Payment status starts at Pending.
- Order items store product name, image, price and quantity snapshots.
- Cart is cleared only after successful order creation.
- Repeated checkout requests use existing order idempotency.

### Inventory

- Stock is deducted atomically with conditional updates.
- Insufficient stock prevents order creation.
- MongoDB transactions are used when supported.
- Standalone fallback restores reserved stock on failure.
- Cancellation restores inventory once using `stockRestored`.
- Repeated cancellation cannot restore stock twice.

## API endpoints

Cart:

- `GET /api/cart`
- `PUT /api/cart`
- `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`
- `DELETE /api/cart/:productId`
- `DELETE /api/cart`

Wishlist:

- `GET /api/wishlist`
- `POST /api/wishlist/:productId`
- `PUT /api/wishlist`
- `DELETE /api/wishlist/:productId`
- `POST /api/wishlist/:productId/to-cart`

Orders:

- `POST /api/orders/quote`
- `POST /api/orders/checkout-status`
- `POST /api/orders`
- `GET /api/orders/my-orders`
- `GET /api/orders/:id`

## Database changes

- Existing Cart and Wishlist models are used.
- Order model includes `stockRestored` for cancellation idempotency.
- Existing order item and shipping snapshots remain.
- No migration or data deletion was performed.

## Tests

Phase 4 tests cover:

- Cart unpublished/out-of-stock rejection
- Quantity above stock rejection
- Cart clear
- Wishlist move-to-cart and wishlist removal
- Cross-user address rejection
- Successful COD order
- Cart clearing after successful order
- Stock deduction
- Cancellation stock restoration once

## Remaining deployment/browser verification

- Browser verification of cart/wishlist and checkout flows.
- Concurrent stock purchase testing against a real replica set or Atlas topology.
- Verification of seller/admin inventory status operations in production.
- Verify Cloudinary and Google environment configuration.
- Verify Render proxy trust and Atlas network/least privilege.

## Recommendation

Phase 4 is complete for the in-repository implementation and isolated HTTP/MongoDB verification.

Deployment still requires live browser and production infrastructure verification.
