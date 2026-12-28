# ShopEase Authentication and Profile Acceptance Report

**Verification date:** 2026-12-28

## Summary

- Backend tests: 73 passed, 0 failed
- Frontend production build: passed
- Frontend lint: passed
- Google OAuth: implemented in code, not operational without Google Cloud credentials
- Profile picture uploads: implemented with Cloudinary, not operational without Cloudinary credentials
- Profile management: implemented
- Address CRUD: implemented
- Existing authentication, CSRF, and tokenVersion protections: preserved

## Features already implemented

- JWT login and logout
- HTTP-only authentication cookies
- Signed CSRF cookie/header validation
- Profile retrieval and allowlisted profile updates
- Address storage embedded in User documents
- Address editing UI and checkout address selection
- Profile default avatar/preview behavior
- MongoDB-backed login and reset throttling

## Features newly implemented

### Google authentication

- Backend verifies Google ID tokens with `google-auth-library`.
- ID token audience and issuer/expiration are verified by Google's verifier.
- Verified email lookup links Google login to an existing account.
- New Google users receive CUSTOMER role.
- ShopEase JWT and cookie behavior are reused.

### Profile management

- Email support was added to authenticated profile updates.
- Protected fields remain excluded:
  - role
  - tokenVersion
  - password
  - reset tokens
- Profile updates remain scoped to `req.user._id`.

### Profile picture

- Added `POST /api/auth/profile-picture`.
- Uses multipart/form-data and Multer memory storage.
- Limits uploads to 5 MB.
- Allows JPEG, PNG and WebP.
- Verifies file signatures.
- Uploads to Cloudinary when configured.
- Stores only the Cloudinary URL in MongoDB.

### Address management

- Added `GET /api/addresses`.
- Added `POST /api/addresses`.
- Added `PUT /api/addresses/:addressId`.
- Added `DELETE /api/addresses/:addressId`.
- Added `PUT /api/addresses/:addressId/default`.
- Enforces 20-address maximum.
- Enforces one default address.
- Makes deletion of a default address promote another address.
- Frontend AddressManagement now uses dedicated address APIs.

## Files created

- `frontend/src/components/GoogleSignInButton.jsx`
- `backend/routes/addressRoutes.js`

## Files modified

- `backend/routes/authRoutes.js`
- `backend/index.js`
- `backend/models/user.js`
- `frontend/src/components/Login.jsx`
- `frontend/src/components/Signin.jsx`
- `frontend/src/components/Profile.jsx`
- `frontend/src/components/PersonalInformation.jsx`
- `frontend/src/components/ContactInformation.jsx`
- `frontend/src/components/AddressManagement.jsx`
- `backend/package.json`
- `frontend/package.json` not changed

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/google` | Verify Google ID token and establish ShopEase session |
| POST | `/api/auth/profile-picture` | Upload profile image |
| GET | `/api/addresses` | List authenticated user's addresses |
| POST | `/api/addresses` | Create address |
| PUT | `/api/addresses/:addressId` | Update address |
| DELETE | `/api/addresses/:addressId` | Delete address |
| PUT | `/api/addresses/:addressId/default` | Set default address |

## Database schema changes

- No new profile collection.
- Existing User `addresses` array remains in use.
- Address count is limited to 20 in route and Mongoose validation.
- Existing User `profilePicture` stores an external URL rather than base64 for the new upload route.

## Google OAuth configuration required

Render environment:

- `GOOGLE_CLIENT_ID`

Vercel environment:

- `VITE_GOOGLE_CLIENT_ID`

Google Cloud configuration:

1. Create or select an OAuth 2.0 Web application.
2. Add the Vercel frontend origin to authorized JavaScript origins.
3. Use the same client ID on frontend and backend.
4. Restart the Render backend and redeploy the Vercel frontend.

Google login is not operational until this configuration exists.

## Cloudinary configuration required

Render environment:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Cloudinary configuration:

1. Create an unsigned or signed upload configuration appropriate for server-side upload.
2. Keep API secret only on Render.
3. Enable the image formats and folders used by ShopEase.

Profile picture upload is not operational until these variables exist.

## Test coverage

Added or updated tests cover:

- Google missing credential
- Google invalid credential
- Google new CUSTOMER role
- Google existing-account role preservation
- Profile retrieval
- Profile allowlisted updates
- Protected field rejection
- Address create/read/delete
- Default address behavior
- Address owner isolation
- 20-address enforcement
- Profile-picture missing configuration/file validation

## Remaining incomplete functionality

- Real Google identity verification requires live Google credentials.
- Cloudinary upload requires live credentials and provider verification.
- Profile-picture delete endpoint is not implemented.
- Address update/default integration needs additional positive HTTP tests.
- Browser-level Google, Cloudinary, and address UI testing remains incomplete.
- No production database or deployment was changed.

## Phase 3 - Product Catalogue and Discovery

### Implemented

- Product management routes for Seller/Admin, including owner-scoped update/delete.
- Seller product listing route at `GET /api/products/mine`.
- Product fields for brand, status, original price, discount, popularity, keywords, specifications, and multiple images.
- Category listing and ADMIN create/update/delete routes at `/api/categories`.
- Category/subcategory validation using the existing ShopEase category map.
- Combined name/brand/keyword search, category/subcategory, price, rating, availability, brand and discount filters.
- Sorting by newest, price, rating and popularity.
- Paginated public and seller listings.
- Product details published-status protection.
- Cloudinary-backed multiple product image upload and removal routes.
- Functional Seller product editor and dashboard product loading, create, edit, delete and stock updates.
- Category data loading and advanced browse filters in the storefront.
- Multiple product image previews and thumbnail selection on the product details page.

### Verification

- Backend: 73 tests passed, 0 failed.
- Frontend: production build passed.
- Frontend lint: passed.
- Isolated HTTP/MongoDB tests cover seller ownership, category listing/reference deletion, combined browse filters, and missing Cloudinary configuration.

### Cloudinary Phase 3 configuration

Live product uploads require:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Missing configuration returns `503` without pretending an upload succeeded.

### Phase 3 remaining work

- Real Cloudinary upload/delete verification with credentials.
- Real browser UI/UX verification for seller editor and multiple-image upload.
- Review rating aggregation is already connected, but real database duplicate/combined sorting can require integration tests.
- Seller dashboard order/analytics sections still require broader live data integration.
