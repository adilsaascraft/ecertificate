# AROICON 2026 frontend implementation

## Frontend routes
- `/login` — delegate email/mobile OTP login (existing page)
- `/verify-otp` — delegate OTP verification (existing page)
- `/dashboard` — delegate certificate dashboard
- `/admin/login` — organizer admin-key login
- `/admin/dashboard` — organizer dashboard, delegate directory, certificate permissions and CSV import

## API routes integrated

### Delegate
- `POST /api/auth/send-otp/email`
- `POST /api/auth/send-otp/mobile`
- `POST /api/auth/verify-otp`
- `GET /api/auth/me`
- `GET /api/certificates`
- `GET /api/certificates/[certificateKey]/download`

### Admin
- `POST /api/admin/auth/login`
- `GET /api/admin/dashboard?page=&limit=&search=`
- `GET /api/admin/delegates?page=&limit=&search=`
- `POST /api/admin/delegates`
- `GET /api/admin/delegates/[delegateId]`
- `PUT /api/admin/delegates/[delegateId]`
- `DELETE /api/admin/delegates/[delegateId]`
- `GET /api/admin/delegates/[delegateId]/certificates`
- `PUT /api/admin/delegates/[delegateId]/certificates`
- `POST /api/admin/delegates/import` (multipart field: `file`)

## Frontend storage
- Delegate JWT remains in `localStorage` using the existing `delegate_access_token` key.
- Admin key is stored in `sessionStorage` under `aroicon_admin_key` and sent as `x-admin-key`.

## CSV import format
The CSV must include `name`, `email`, and all 12 certificate-key columns from `lib/config/certificates.ts`. Certificate permission cells must use the boolean format expected by the import API.

## Dependencies added
- `react-hook-form`
- `@hookform/resolvers`
- `sonner`

Run `npm install` after extracting the archive. A fresh lockfile will be generated for the added dependencies. The original uploaded `.env` was intentionally excluded from the returned archive; copy your existing secrets into `.env` using `.env.example` as a reference.

## Important backend asset requirement
The uploaded archive contains an empty `private/certificates/` directory. The PDF download route expects the 12 certificate template PDFs there. Add the organizer-provided PDFs using the exact file names in `lib/config/certificate-templates.ts` before testing certificate downloads.
