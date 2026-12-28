# ShopEase Complete Security Audit

**Audit date:** 2026-12-28  
**Scope:** Backend routes, middleware, controllers, services, Mongoose models, database configuration, frontend API usage, environment setup, and backend tests  
**Method:** Static source review and route-to-database trace  
**Change policy:** The audit itself made no application or database changes; remediation was applied only after the user selected follow-up remediation.

## Remediation Status

Follow-up remediation was applied after the initial audit. The source now includes:

- Cookie request Origin validation for cross-site CSRF attempts
- Login failure throttling
- JWT token-version invalidation on logout/password reset
- ADMIN-only role management
- Server-backed cart and wishlist routes
- Seller inventory/dashboard and order-status routes
- Admin user/product/analytics routes
- Password reset request and reset-token routes
- Text-length constraints
- User-scoped order tracking
- Delivered-purchase review gating

## 1. Architecture Overview

### Backend structure

- Express entrypoint: `backend/index.js`
- Route modules: `backend/routes/`
- Authentication middleware: `backend/middleware/authMiddleware.js`
- Controllers: `backend/controllers/`
- Services: `backend/services/`
- Domain status logic: `backend/domain/`
- Mongoose models: `backend/models/`
- Database connection: `backend/config/db.js`
- Tests: `backend/tests/`

### Runtime architecture

The frontend is a React/Vite application deployed on Vercel. The Express API is deployed on Render and connects to MongoDB Atlas through Mongoose.

The API mounts:

- `/api/auth`
- `/api/products`
- `/api/orders`
- `/api/reviews`

The only separate HTTP endpoint is `GET /`.

### Authentication and role model

- Login issues a JWT and an HTTP-only cookie.
- JWT claims contain `userId`, issuer, audience, and a one-day expiration.
- Protected routes verify Bearer tokens or the `token` cookie.
- `authenticateUser` reloads the User and places it in `req.user`.
- Roles are stored on the User model as `CUSTOMER`, `SELLER`, or `ADMIN`.
- Registration always sets `CUSTOMER`.
- Role changes are expected to occur outside request-body-driven application code because the role field is immutable and no role-management endpoint exists.
- A missing role in an existing user document is defaulted to `CUSTOMER` during authentication.
- `authorizeRoles(...roles)` checks `req.user.role`.

### Frontend authorization

Frontend routes and UI components can influence navigation and display, but the backend does not trust frontend role or user state. Backend decisions use the database-backed user and verified JWT or cookie.

## 2. Endpoint Inventory

| Endpoint | Method | Authentication | Required role | Ownership check | Findings |
|---|---|---|---|---|---|
| `/` | GET | Public | None | No | Informational health/welcome endpoint |
| `/api/auth/register` | POST | Public | None | No | Registration forces CUSTOMER; email enumeration remains for existing registrations |
| `/api/auth/login` | POST | Public | None | No | Generic credential failure; no rate limiting or login lockout |
| `/api/auth/logout` | POST | Public | None | No | Clears cookie; no server-side token revocation |
| `/api/auth/profile` | GET | JWT Bearer or cookie | Authenticated user | Own profile | Uses `req.user._id` |
| `/api/auth/profile` | PUT | JWT Bearer or cookie | Authenticated user | Own profile | Allowlisted fields; role/password/email are excluded |
| `/api/products/add` | POST | JWT Bearer or cookie | SELLER or ADMIN | Owner assigned from `req.user` | Request fields allowlisted; CSRF risk due cross-site cookie |
| `/api/products/browse` | GET | Public | None | No | Search, category, price, sort, and pagination validated/capped |
| `/api/products/:id` | GET | Public | None | No | ObjectId syntax validated |
| `/api/products` | GET | Public | None | No | Public catalog read |
| `/api/products/:id` | PUT | JWT Bearer or cookie | SELLER or ADMIN | Seller must own product; Admin allowed | Allowlisted update; owner-scoped seller query |
| `/api/products/:id` | DELETE | JWT Bearer or cookie | SELLER or ADMIN | Seller must own product; Admin allowed | Owner-scoped seller query |
| `/api/orders/quote` | POST | JWT Bearer or cookie | Authenticated user | Database product lookup | User not used in quote result; no write occurs |
| `/api/orders/checkout-status` | POST | JWT Bearer or cookie | Authenticated user | Order ID derived from user and idempotency key | Owner included in database query |
| `/api/orders` | POST | JWT Bearer or cookie | Authenticated user | Order user assigned from `req.user._id` | Idempotency and stock reservation protect checkout |
| `/api/orders/my-orders` | GET | JWT Bearer or cookie | Authenticated user | Filtered by `req.user._id` | No cross-user query parameter accepted |
| `/api/reviews/product/:productId` | GET | Public | None | No | Public projection and summary; private user fields omitted |
| `/api/reviews/product/:productId` | POST | JWT Bearer or cookie | CUSTOMER, SELLER or ADMIN | Review user assigned from `req.user._id` | Purchase verification absent; CSRF risk |
| `/api/reviews/:reviewId` | PUT | JWT Bearer or cookie | CUSTOMER, SELLER or ADMIN | `_id` and `req.user._id` | Owner-scoped update |
| `/api/reviews/:reviewId` | DELETE | JWT Bearer or cookie | CUSTOMER, SELLER or ADMIN | `_id` and `req.user._id` | Owner-scoped delete |
| `/api/cart` | GET | JWT Bearer or cookie | Authenticated user | Filtered by `req.user._id` | Server-backed cart |
| `/api/cart` | PUT | JWT Bearer or cookie | Authenticated user | Owner document keyed by `req.user._id` | Allowlisted product IDs and quantity bounds |
| `/api/cart/:productId` | DELETE | JWT Bearer or cookie | Authenticated user | Owner document keyed by `req.user._id` | Server-backed ownership |
| `/api/wishlist` | GET | JWT Bearer or cookie | Authenticated user | Filtered by `req.user._id` | Server-backed wishlist |
| `/api/wishlist` | PUT | JWT Bearer or cookie | Authenticated user | Owner document keyed by `req.user._id` | ObjectIds and 500-item bound |
| `/api/wishlist/:productId` | DELETE | JWT Bearer or cookie | Authenticated user | Owner document keyed by `req.user._id` | Server-backed ownership |
| `/api/seller/dashboard` | GET | JWT Bearer or cookie | SELLER or ADMIN | SELLER filter uses own product IDs | Cross-seller data excluded |
| `/api/seller/inventory` | GET | JWT Bearer or cookie | SELLER or ADMIN | SELLER filter uses own products | Cross-seller data excluded |
| `/api/seller/orders/:id/status` | PATCH | JWT Bearer or cookie | SELLER or ADMIN | Seller order must contain owned product | Status transition service reused |
| `/api/admin/users` | GET | JWT Bearer or cookie | ADMIN | Administrative scope | No CUSTOMER access |
| `/api/admin/products` | GET | JWT Bearer or cookie | ADMIN | Administrative scope | No CUSTOMER access |
| `/api/admin/analytics` | GET | JWT Bearer or cookie | ADMIN | Administrative scope | No CUSTOMER access |
| `/api/auth/users/:id/role` | PUT | JWT Bearer or cookie | ADMIN | Targeted user role change | Unknown roles rejected |
| `/api/auth/forgot-password` | POST | Public | None | No | Generic response to prevent enumeration |
| `/api/auth/reset-password` | POST | Public reset token | No application role | Single-use hashed reset token | Expiration and password length enforced |

## 3. Authentication Findings

### F-01 - Cross-Site Cookie Authentication Enables CSRF Writes

**Severity:** HIGH  
**Confidence:** 9/10

**Affected endpoints**

- `POST /api/products/add`
- `POST /api/reviews/product/:productId`
- `PUT /api/auth/profile`
- Other cookie-authenticated state-changing endpoints

**File and location**

- `backend/routes/authRoutes.js:8-12` sets `SameSite=None` and `Secure=true` in production.
- `backend/index.js:20-31` enables credentials and allows known origins.
- `backend/middleware/authMiddleware.js:4-15` accepts the cookie directly.
- `backend/routes/productRoutes.js:22-52` processes product writes.
- `backend/routes/reviewRoutes.js:12-14` processes review writes.

**Description**

The production cookie is sent cross-site because it uses `SameSite=None`. The API accepts that cookie as authentication and has no CSRF token or Origin/Referer validation. A cross-origin HTML form can submit to a POST endpoint that accepts `application/x-www-form-urlencoded` because Express parses that format.

**Impact**

A seller or administrator may unknowingly create products or a signed-in user may unknowingly create or alter reviews. Profile updates also accept server-side fields, but a simple cross-site form cannot make arbitrary PUT requests in the current configuration.

**Root cause**

Cookie authentication was enabled for cross-origin frontend/API deployments without an application-level CSRF defense.

**Remediation**

- Prefer `SameSite=Lax` if the frontend and backend can share a same-site context.
- Otherwise retain `SameSite=None` only with a same-origin CSRF defense.
- Validate the `Origin` header against an explicit allowlist for state-changing requests.
- Add CSRF tokens for cookie-authenticated POST/PUT/PATCH/DELETE requests.
- Do not rely on CORS alone for CSRF protection.

**Regression tests**

- Cross-origin POST without Origin/CSRF token is rejected.
- Allowed same-origin requests succeed.
- Seller/Admin product creation requires both valid session and CSRF protection.
- Review POST/PUT/DELETE operations reject missing or invalid CSRF values.

### F-02 - No Login Brute-Force or Abuse Controls

**Severity:** MEDIUM  
**Confidence:** 10/10

**Affected endpoint**

- `POST /api/auth/login`

**File and location**

- `backend/routes/authRoutes.js:73-130`
- No rate-limiter middleware exists in `backend/index.js:1-57`

**Description**

Login performs a password comparison with no IP, account, or device-level rate limit and no account lockout or delay.

**Impact**

Credential stuffing and distributed password guessing can consume backend and database resources.

**Root cause**

No throttling, lockout, or monitoring middleware is implemented.

**Remediation**

- Add per-IP and per-account throttling.
- Use exponential backoff or temporary lockout after repeated failures.
- Record security audit events and alert on abnormal volume.
- Consider account-level recovery controls.

**Regression tests**

- Repeated failures exceed the threshold and receive `429`.
- Successful login resets or reduces the applicable failure counter.
- Per-account limits do not allow bypass by changing IP only.

### F-03 - JWT Copy Remains Valid After Logout

**Severity:** MEDIUM  
**Confidence:** 10/10

**Affected endpoints**

- All JWT-protected routes

**File and location**

- `backend/routes/authRoutes.js:137-145`
- `backend/middleware/authMiddleware.js:19-52`

**Description**

Logout clears the cookie but does not revoke tokens. Bearer tokens returned to API callers remain valid until expiration.

**Impact**

A copied or stolen token remains usable for up to one day after logout or account compromise.

**Root cause**

The application has stateless JWT validation and no server-side revocation or refresh state.

**Remediation**

- Prefer short-lived JWTs plus a refresh session or maintain a denylist.
- Add an authenticated logout record using a token identifier and server-side session store.
- On password reset or role change, invalidate existing sessions.

**Regression tests**

- Revoked token is rejected.
- Logout with a valid cookie removes subsequent cookie access.
- Role change invalidates incompatible existing sessions.

### F-04 - Registration Allows Existing-Email Enumeration

**Severity:** LOW  
**Confidence:** 10/10

**Affected endpoint**

- `POST /api/auth/register`

**File and location**

- `backend/routes/authRoutes.js:15-71`

**Description**

Registration returns `409` when an email is already registered while valid new registrations return `201`.

**Impact**

Attackers can determine whether an email is registered.

**Root cause**

The registration response distinguishes existing and new accounts.

**Remediation**

- Use a generic registration result where possible.
- If the existing account policy must be explicit, apply registration throttling.

**Regression tests**

- Existing and absent addresses produce the intended non-disclosing behavior.
- Registration throttling remains effective.

### F-05 - JWT Session Configuration Depends on Deployment Environment

**Severity:** MEDIUM  
**Potential**

**Affected endpoints**

- All JWT-protected routes

**File and location**

- `backend/routes/authRoutes.js:100-112`
- `backend/middleware/authMiddleware.js:19-34`

**Description**

JWT verification is configured correctly for the issued token algorithm, issuer, audience, and expiration. Security depends on `JWT_SECRET` being unique and present in deployment environments. The local environment file contains a plaintext application secret and MongoDB credentials, although it is ignored by Git.

**Impact**

If a weak or copied JWT secret is used in production, token forgery becomes possible.

**Root cause**

Secrets are environment-dependent and no startup-time secret-strength validation exists.

**Remediation**

- Ensure the deployed secret is high entropy and unique.
- Fail startup when `JWT_SECRET` or `MONGO_URI` is missing.
- Rotate the local/deployed credentials if any environment file or secret has been shared.
- Keep `.env` files ignored and untracked.

**Regression tests**

- Server does not start with missing JWT secret.
- Server rejects tokens signed with another secret.
- Expired, wrong-issuer, wrong-audience, and wrong-algorithm tokens are rejected.

## 4. Authorization Findings

### F-06 - No Server-Backed Seller or Admin Provisioning

**Severity:** HIGH  
**Confidence:** 10/10

**Affected surface**

- Seller/Admin role assignment
- Seller dashboard
- Admin dashboard

**File and location**

- `backend/models/user.js:37-45`
- No role-management routes exist under `backend/routes/`
- Frontend dashboard routes exist at `frontend/src/App.jsx:41-42`

**Description**

The backend supports SELLER and ADMIN roles, but there is no server endpoint or controlled provisioning workflow in the application to assign those roles. Role assignment currently depends on direct database manipulation or pre-existing records.

**Impact**

The role model may remain undeployable or become administratively inconsistent. It also means role assignment is not auditable or protected by a backend authorization workflow.

**Root cause**

The role enum and middleware were added without administrative role-management endpoints.

**Remediation**

- Implement an ADMIN-only role management API.
- Never accept role changes from public registration or profile endpoints.
- Require re-authentication or audit approval for privilege elevation.
- Add role-change audit logging and inventory existing database roles.

**Regression tests**

- Only ADMIN can change another user's role.
- Customer cannot elevate itself to SELLER or ADMIN.
- Role changes cannot accept unknown role values.
- Unprivileged role-management requests return `403`.

### F-07 - Legacy Ownerless Products Cannot Be Managed by Sellers

**Severity:** MEDIUM  
**Potential**

**Affected endpoint**

- `PUT /api/products/:id`
- `DELETE /api/products/:id`

**File and location**

- `backend/models/Product.js:6-12`
- `backend/routes/productRoutes.js:17-18,116-169`

**Description**

Seller ownership is enforced using `Product.owner`. The field is optional and existing products without `owner` are not manageable by sellers. The Admin role can still manage them.

**Impact**

Ownership can prevent legitimate seller management of legacy products or lead to operator mistakes during migration.

**Root cause**

Ownership is newly required for authorization but was not backfilled for existing records.

**Remediation**

- Use a controlled migration to assign existing products to correct seller accounts.
- Do not implement a broad fallback that allows any seller to manage ownerless products.
- Record migration coverage and unresolved records.

**Regression tests**

- Seller cannot manage ownerless product by guessing its ID.
- Admin can manage ownerless product.
- Migrated product is manageable only by its assigned seller.

### F-08 - Review Integrity Is Not Verified Against a Purchase

**Severity:** MEDIUM  
**Potential**

**Affected endpoint**

- `POST /api/reviews/product/:productId`

**File and location**

- `backend/routes/reviewRoutes.js:12`
- `backend/controllers/reviewController.js:6-25`
- `backend/models/Review.js:1-12`

**Description**

Any authenticated CUSTOMER, SELLER, or ADMIN can create a review for a product. The backend does not verify an order or delivered purchase.

**Impact**

Fake or unverified reviews can affect purchase decisions and product ratings.

**Root cause**

The review model stores only product and user fields and no verified-purchase state.

**Remediation**

- Require a delivered order containing the product before accepting a review.
- Alternatively, expose an explicit "verified purchase" badge only when an order match is confirmed.
- Prevent one review per user/product and retain existing unique index.

**Regression tests**

- Non-purchaser cannot create a review.
- Delivered purchaser can create one review.
- Duplicate review submission updates or rejects according to the intended contract.

## 5. Ownership and IDOR Findings

### F-09 - Profile and Order Ownership Are Protected

**Severity:** Informational  
**Confirmed protected behavior**

**File and location**

- `backend/routes/authRoutes.js:147-286`
- `backend/controllers/orderController.js:42-48`
- `backend/services/orderService.js:18-20,82-86`

**Description**

Profile updates use `req.user._id`, order creation assigns `req.user._id`, and My Orders filters by `req.user._id`. Checkout status derives and looks up the order using both user and request key.

**Impact**

No direct cross-user order/profile IDOR was found in these endpoints.

**Regression tests**

- User A cannot fetch User B's order by a guessed ID or request key.
- Profile update always changes only the authenticated user.
- Checkout status lookup with another user's idempotency key is denied or returns no order.

### F-10 - Product and Review Mutations Are Ownership-Scoped

**Severity:** Informational  
**Confirmed protected behavior**

**File and location**

- `backend/routes/productRoutes.js:116-169`
- `backend/controllers/reviewController.js:27-72`

**Description**

Seller product updates/deletes verify ownership in code and database queries. Review update/delete queries include `req.user._id`.

**Impact**

No direct cross-seller product or cross-user review mutation was found in the reviewed routes.

**Regression tests**

- Seller A cannot update or delete Seller B's product.
- User A cannot update or delete User B's review.
- Admin behavior is explicitly tested.

## 6. Input Validation Findings

### F-11 - Excessively Large and Unbounded Text Fields

**Severity:** LOW  
**Confidence:** 8/10

**Affected endpoints**

- `POST /api/auth/register`
- `PUT /api/auth/profile`
- `POST /api/products/add`
- `PUT /api/products/:id`

**File and location**

- `backend/models/user.js:14-67`
- `backend/routes/authRoutes.js:180-278`
- `backend/routes/productRoutes.js:22-52,116-142`
- `backend/models/Product.js:14-58`

**Description**

Names, addresses, product descriptions, and category strings have few or no maximum lengths. Express accepts JSON bodies up to 8 MB and URL-encoded bodies up to 8 MB.

**Impact**

Large or malformed values can inflate database documents or produce poor validation and denial-of-service behavior.

**Remediation**

- Add Mongoose `maxlength` and route-level bounds.
- Limit addresses and address-array length.
- Use a lower JSON limit for profile and product fields.
- Validate category enums rather than relying only on route browsing logic.

**Regression tests**

- Oversized names, descriptions, addresses, and arrays are rejected.
- Valid maximum-length values remain accepted.

### F-12 - Public Pagination and Search Do Not Introduce Confirmed IDOR

**Severity:** Informational

**File and location**

- `backend/routes/productRoutes.js:56-114`
- `backend/controllers/reviewController.js:74-99`

**Description**

Product pagination is capped at 48 and review pagination at 50. Search escapes regex metacharacters and is limited to 100 characters.

**Impact**

No direct data-exposure or pagination abuse was confirmed.

**Regression tests**

- Oversized limits clamp to caps.
- Regex metacharacters are treated literally.
- Invalid ObjectIds return `400`.

## 7. Database Security Findings

### F-13 - MongoDB Credentials and JWT Secret Stored in Local Environment File

**Severity:** LOW  
**Confidence:** 9/10

**File and location**

- `backend/.env`
- `backend/.gitignore:2-3`
- `backend/config/db.js:3-8`

**Description**

The local environment file contains a MongoDB URI and JWT secret. It is ignored by Git and was not found in the Git index.

**Impact**

The current machine or deployment environment may expose credentials through logs, backups, screenshots, or secret-sharing mistakes. It does not prove an existing GitHub credential leak.

**Root cause**

Secrets are stored in plaintext local environment files and must be rotated/provisioned separately.

**Remediation**

- Rotate credentials if they have been shared.
- Keep Render and local secrets outside source control.
- Fail startup for missing configuration.
- Restrict the MongoDB Atlas network and database user permissions.

**Regression tests**

- Confirm environment files remain untracked.
- Start validation rejects missing database/JWT configuration.

### F-14 - Database Operations Use Parameterized Mongoose Queries

**Severity:** Informational

**Description**

The reviewed route and service operations use Mongoose documents and parameterized ObjectId fields rather than raw MongoDB query strings. No confirmed MongoDB injection sink was found.

**Residual risk**

Search uses generated `$regex` values after escaping metacharacters. Do not pass raw request objects into query objects or update operators.

## 8. Frontend and Endpoint Gaps

### F-15 - Password Recovery UI Has No Backend Route

**Severity:** LOW  
**Affected endpoint**

- Frontend calls `/api/auth/forgot-password`

**File and location**

- `frontend/src/components/RecoveryPage.jsx:17`
- No corresponding route exists in `backend/routes/`

**Description**

The frontend invokes a password recovery endpoint that the backend does not implement.

**Impact**

Broken recovery functionality; no current account compromise from this route was found.

**Remediation**

- Implement a tokenized password reset flow or remove/disable the UI.
- Use short-lived random tokens, invalidate after use, and avoid account enumeration.

**Regression tests**

- Unknown and known email receive a consistent response.
- Reset token expires and is single-use.

### F-16 - Seller/Admin and Cart/Wishlist API Surfaces Are Missing

**Severity:** MEDIUM  
**Potential**

**File and location**

- `frontend/src/App.jsx:41-42`
- `frontend/src/components/SellerDashboard/`
- `frontend/src/components/AdminDashboard/`
- `frontend/src/context/CartContext.jsx`
- `frontend/src/context/WishlistContext.jsx`

**Description**

The frontend contains seller/admin dashboard UI and browser-local cart/wishlist state, but no corresponding protected backend routes exist.

**Impact**

Dashboard or cart operations cannot be treated as server-enforced features. They cannot currently expose backend data, but they also do not provide secure server-side ownership or inventory control.

**Remediation**

- Implement authenticated, role-protected dashboard APIs.
- Add server-backed cart/wishlist with owner filtering.
- Add inventory and analytics queries scoped to the seller, excluding other sellers.

**Regression tests**

- Customer cannot access seller/admin API routes.
- Seller sees only own products and permitted order data.
- Admin sees only authorized administrative data.
- Cross-user cart/wishlist access returns `403` or no resource.

## 9. Test Coverage Gaps

Existing backend tests cover:

- JWT missing-token and invalid-token rejection
- JWT issuer/audience/algorithm behavior
- Role middleware denial
- Default CUSTOMER role
- Product authentication and route filtering
- Product hierarchy validation
- Review public response privacy
- Review update/delete owner filtering
- Order stock, idempotency, and status transitions

Missing coverage:

- Login brute-force/rate limiting
- Cross-origin CSRF and Origin validation
- Logout and token revocation
- Role elevation and role-management APIs
- Seller cross-owner product update/delete
- Admin permission boundaries
- Profile field validation edge cases
- Registration enumeration
- Password reset
- Cart/wishlist server ownership
- Seller inventory and analytics scoping
- MongoDB transaction failure and stock restoration in integration tests
- Production CORS and SameSite cookie behavior
- Error-handler and malformed JSON behavior

## 10. Prioritized Remediation Plan

### Immediate

1. Add Origin/CSRF defenses for cookie-authenticated state-changing requests.
2. Add login throttling and account abuse monitoring.
3. Implement JWT/session revocation or shorten token lifetime.
4. Build controlled ADMIN-only role provisioning.

### Near term

1. Add verified-purchase review enforcement or explicit review integrity policy.
2. Implement server-backed cart and wishlist APIs.
3. Add seller-scoped dashboard, inventory, and analytics APIs.
4. Implement or remove password recovery.
5. Migrate ownerless existing products with an auditable ownership assignment.

### Hardening

1. Add maximum lengths for profile and product fields.
2. Add startup validation for required secrets.
3. Rotate credentials if any secret has been shared.
4. Restrict MongoDB Atlas network access and database roles.
5. Add integration tests for all protected endpoints and cross-user/role boundaries.

## 11. Final Assessment

No confirmed direct cross-user profile, order, review, or cross-seller product IDOR was found in the reviewed endpoint implementation.

The most important remaining risks are:

1. Cross-site CSRF exposure for cookie-authenticated write endpoints.
2. Missing login abuse protection.
3. No server-side JWT revocation or role provisioning workflow.
4. Missing server-backed seller/admin/cart/wishlist feature surfaces.
5. Review integrity can be abused without purchase verification.

## Remediation Verification

- Backend: `cd backend && npm test` - 30 tests pass.
- Frontend: `cd frontend && npm run build` - production build passes.
- Database records and production data were not modified.
- Remaining deployment work: configure strong JWT/Mongo secrets, GMAIL reset credentials, `FRONTEND_URL`, and production environment variables.
