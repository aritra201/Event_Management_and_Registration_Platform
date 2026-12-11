# Event Management & Registration Platform — API (backend)

REST API for organizers to create events, build landing pages and registration forms, manage tickets and participants, and for the public to register. Includes optional platform **admin** APIs, **SMTP** e-mail, and **Cloudinary** uploads (images + registration tickets with QR).

Pair with the React frontend: [`Event_Management_and_Registration_Platform_frontend`](../Event_Management_and_Registration_Platform_frontend).

---

## Tech stack

| Layer | Choice |
|--------|--------|
| Runtime | Node.js (CommonJS) |
| HTTP | Express 5 |
| Database | PostgreSQL + Sequelize |
| Auth | JWT (access + refresh), optional Google ID token |
| Uploads | Cloudinary (images, ticket PNG/PDF) |
| Mail | Nodemailer (SMTP) |
| Tickets | `pdfkit`, `qrcode` |

**Base path:** `http://localhost:3005/api/v1` (configurable via `PORT`).

---

## Features

- Organization signup (e-mail OTP), login, Google sign-in, forgot/reset password
- Organization profile and logo upload
- Events lifecycle: draft → publish → unpublish → close registrations → cancel
- Landing page builder (sections, theme, templates `classic` / `modern`)
- Custom registration form fields with server-side validation
- Ticket categories, registration window, capacity
- Public event page by **slug** (`published` / `closed` / `cancelled`)
- Public registration with dynamic answers; confirmation e-mail (best-effort)
- **QR tickets:** on registration, PNG/PDF uploaded to Cloudinary; QR on ticket opens the hosted PNG on mobile
- Organizer: participants list, filters, CSV export, per-event stats
- **Admin:** platform stats, org activate/deactivate, event take-down

---

## Prerequisites

- **Node.js** 18+ (20+ recommended)
- **PostgreSQL** 14+
- Optional: Cloudinary account, SMTP (Gmail App Password works in dev)

---

## Quick start

```bash
cd Event_Management_and_Registration_Platform
cp .env.example .env
# Edit .env: DB_*, JWT_SECRET*, FRONTEND_URL, CLOUDINARY_URL (recommended)

npm install
npm run dev
```

1. Create database `event_platform` (or name in `DB_NAME`).
2. For local schema sync, set in `.env`:
   ```env
   DB_SYNC=yes
   DB_ALTER=true
   ```
   Then restart the server once. Remove or set `DB_SYNC=no` in shared environments.
3. Add ticket URL columns (if not using `DB_ALTER` on existing DB):
   ```bash
   npm run db:ticket-urls
   ```
4. Create admin user (optional):
   ```bash
   # Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first
   npm run seed:admin
   ```

Frontend (port **3000**):

```bash
cd ../Event_Management_and_Registration_Platform_frontend
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_BASE_URL=http://localhost:3005/api/v1` and matching `FRONTEND_URL=http://localhost:3000` on the backend.

---

## Environment variables

Copy from [`.env.example`](.env.example).

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Default `3005` |
| `NODE_ENV` | No | `development` / `production` |
| `FRONTEND_URL` | **Yes** (prod) | CORS origin, e-mail links, default QR fallback |
| `JWT_SECRET` / `JWT_SECRET_REFRESH` | **Yes** | Access & refresh signing |
| `JWT_ACCESS_EXPIRY` / `JWT_REFRESH_EXPIRY` | No | e.g. `1h`, `30d` |
| `DB_*` | **Yes** | PostgreSQL connection |
| `DB_SYNC` | Dev only | `yes` to run `sequelize.sync` on start |
| `DB_ALTER` | Dev only | `true` to alter tables to match models |
| `CLOUDINARY_URL` | Recommended | Image uploads + registration tickets |
| `MAIL_*` | Optional | SMTP; dev skips send if unset |
| `GOOGLE_CLIENT_ID` | Optional | Google login (same as frontend) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional | `npm run seed:admin` |

---

## NPM scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Nodemon API |
| `npm start` | Production start |
| `npm run seed:admin` | Create platform admin (`role_id = 2`) |
| `npm run db:ticket-urls` | `ALTER TABLE` for `ticket_png_url` / `ticket_pdf_url` |
| `npm run backfill:tickets` | Upload Cloudinary tickets for existing registrations |

---

## API overview

All JSON responses use:

```json
{ "success": true, "message": "...", "data": { }, "meta": { "pagination": { } } }
```

Paginated lists use **`meta.pagination`**.

| Prefix | Auth | Purpose |
|--------|------|---------|
| `/auth/*` | Mixed | Register, OTP, login, refresh, logout, Google, password reset |
| `/organization/me` | Org JWT | Profile GET/PUT |
| `/uploads/image` | Org JWT | Multipart image → Cloudinary |
| `/events/*` | Org JWT | CRUD, publish, landing, form fields, tickets, registrations, stats, preview |
| `/dashboard/summary` | Org JWT | Dashboard aggregates |
| `/public/events/:slug` | None | Public event payload |
| `/public/events/:slug/register` | None | Create registration |
| `/public/registrations/:code` | None | Confirmation details |
| `/public/registrations/:code/ticket` | None | PDF/PNG ticket (`?format=pdf\|png`, optional `?redirect=1`) |
| `/admin/*` | Admin JWT | Stats, orgs, events take-down |

**Roles:** `1` = organization, `2` = admin.

**401 codes:** `TOKEN_EXPIRED` (refresh), `TOKEN_REVOKED`, `INVALID_TOKEN`.

**Public registration errors:** `422` with `errors: { field_key: "message" }`.

---

## Registration tickets & QR

1. After a successful `POST /public/events/:slug/register`, the API generates ticket **PDF** and **PNG** (card with details + QR).
2. Files are uploaded to Cloudinary under `event-tickets/{slug}/{code}/`.
3. The embedded **QR** points at the **Cloudinary PNG URL** so scanning on a phone opens the ticket image.
4. URLs are stored on `registrations.ticket_png_url` and `ticket_pdf_url` and returned in register/confirmation responses.

Requires **`CLOUDINARY_URL`**. If upload fails, registration still succeeds; tickets are generated on demand via `/ticket` until backfilled.

```bash
npm run backfill:tickets
# or: node scripts/backfill-registration-tickets.js REGCODE
```

---

## Project structure

```
src/
├── index.js              # Express app, CORS, /api/v1
├── config/               # env, db, cloudinary
├── routes/               # auth, events, public, admin, …
├── controllers/
├── services/             # business logic
├── model/schema/         # Sequelize models
├── middlewares/          # auth, roles, upload, validation
├── utils/
└── templates/email/
scripts/
├── seed-admin.js
├── add-registration-ticket-urls.js
└── backfill-registration-tickets.js
```

---

## Security & operations

- **CORS** allows a single origin: `FRONTEND_URL`.
- **Helmet** is enabled; ticket downloads use blob/redirect patterns on the frontend (not cross-origin `<img>` to API).
- Rate limiting is applied on sensitive auth routes.
- Do not commit `.env`. Rotate JWT secrets in production.
- Set production `FRONTEND_URL` to your deployed SPA URL.

---

## Related documentation

- [Frontend README](../Event_Management_and_Registration_Platform_frontend/README.md)

---

## License

ISC