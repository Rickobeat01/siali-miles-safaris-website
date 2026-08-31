# Siali Miles Safaris — Dynamic Website & Admin Panel

A full Node.js/Express conversion of the original static Siali Miles Safaris site.
Public pages are now rendered from a SQLite database, and there's a complete
admin panel for managing content, images, and customer enquiries.

## Stack

- **Server**: Node.js + Express
- **Templates**: EJS (server-rendered, reuses the original CSS design)
- **Database**: SQLite via `better-sqlite3` (single file, zero setup)
- **Auth**: `express-session` + `bcryptjs` (hashed passwords, session cookies)
- **Uploads**: `multer` (images stored in `public/uploads`, validated by type/size)
- **Flash messages**: `connect-flash` (success/error banners in the admin panel)

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. (optional) copy the example env file and adjust values
cp .env.example .env

# 3. Start the server (this also creates and seeds the database on first run)
npm start
```

The site will be running at **http://localhost:3000**.

### Default admin login

On first run, a default admin account is created automatically:

- **URL:** http://localhost:3000/admin/login
- **Username:** `admin`
- **Password:** `ChangeMe123!`

**Change this password immediately** after your first login, via
Admin → Account → Change Password. You can also override the default
username/password before the first run by setting `DEFAULT_ADMIN_USERNAME`
and `DEFAULT_ADMIN_PASSWORD` in your `.env` file.

## Project Structure

```
siali-app/
├── server.js                  # App entry point, middleware setup, route mounting
├── database/
│   ├── db.js                  # SQLite connection + schema (creates tables if missing)
│   ├── seed.js                 # Seeds default admin, settings, and starter content
│   └── generate_placeholders.js  # One-off script: generates placeholder images
├── middleware/
│   ├── auth.js                # Session-based route protection for /admin
│   └── upload.js               # Multer config: image type/size validation
├── utils/
│   └── settings.js             # Read/write helper for the site-wide settings table
├── routes/
│   ├── public.js               # Home, Safaris, Destinations, Gallery, About, Contact
│   └── admin.js                 # Login, dashboard, CRUD for every content type, enquiries
├── views/
│   ├── partials/               # Shared header/nav/footer for public pages
│   ├── admin/                  # All admin panel pages + admin/partials layout
│   └── *.ejs                   # Public page templates
└── public/
    ├── css/style.css           # Original site stylesheet (with the bug fixes applied earlier)
    ├── css/admin.css           # Admin panel styling (matches site brand colors)
    ├── js/script.js            # Mobile nav toggle
    ├── images/                 # Placeholder images (replace with real photos)
    └── uploads/                # Admin-uploaded images land here
```

## Content Management

Everything below is editable from the admin panel — no code changes needed:

| Content type   | Where to manage it        | Notes                                      |
|----------------|----------------------------|---------------------------------------------|
| Safaris        | Admin → Safaris             | Image upload, "featured" flag for homepage |
| Destinations   | Admin → Destinations         | Image upload                               |
| Gallery images | Admin → Gallery              | Image upload, optional caption             |
| Services       | Admin → Services              | Shown on Home, About, and Contact pages    |
| Site settings  | Admin → Site Settings          | Phone, email, WhatsApp, address, tagline   |
| Enquiries      | Admin → Enquiries              | View, mark new/read/responded, delete      |

Deleting a Safari, Destination, or Gallery image also deletes its uploaded
file from disk (seeded placeholder images under `/images/` are never
deleted this way — only files under `/uploads/`).

## Enquiries

The Contact page form now writes directly to the database instead of doing
nothing. Every submission is validated server-side (name, valid email, and
a message are required) and appears immediately in Admin → Enquiries with
a "new" status. Opening an enquiry automatically marks it "read"; you can
manually mark it "responded" once you've followed up, or delete it.

## Images

No real photography was provided with the original project, so
`public/images/` currently contains solid-color placeholder files (saved
with `.jpg` extensions to match the seeded data, though the bytes are
actually PNG — browsers display them fine via content sniffing, but you
should replace them with real photos). You can:

- Replace files directly in `public/images/` for the seeded/default content, **or**
- Use the admin panel to upload real photos for Safaris, Destinations, and
  Gallery — uploaded images automatically go to `public/uploads/` and take
  priority over the placeholders.

To regenerate placeholders (e.g. after wiping the images folder):

```bash
node database/generate_placeholders.js
```

## Database & Uploads Location

By default, the SQLite database lives at `database/siali.db` and uploaded
images land in `public/uploads/` -- this just works for local development.

For production hosts with a mounted persistent disk (see Deployment below),
set these in your `.env` to point both at a folder on that disk so your
data survives redeploys:

```
DB_PATH=/var/data/siali.db
UPLOADS_DIR=/var/data/uploads
```

Uploaded images are still served at the same `/uploads/...` URLs regardless
of where `UPLOADS_DIR` physically points -- no template or database changes
needed.

SQLite database file lives at `database/siali.db` (or wherever `DB_PATH`
points) and is created automatically on first run. To start completely
fresh (wipes all content, enquiries, and the admin account):

```bash
rm database/siali.db database/siali.db-shm database/siali.db-wal
npm start
```

## Deployment

This app needs a host with a **persistent filesystem** -- serverless
platforms like Vercel won't work, since they wipe the filesystem between
requests and your SQLite database and uploaded images would be lost.

Good options: [Render](https://render.com) (recommended for simplicity),
[Railway](https://railway.com), or a small VPS (DigitalOcean, Linode).

General steps, using Render as an example:

1. Push this project to a GitHub repository (`node_modules`, `.env`, and
   the database file are already excluded via `.gitignore`).
2. Create a new Web Service on Render, connect the repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add a **persistent disk** in Render's dashboard, mounted at a path like
   `/var/data`.
5. Set environment variables: `SESSION_SECRET` (a long random string),
   `DB_PATH=/var/data/siali.db`, `UPLOADS_DIR=/var/data/uploads`.
6. Deploy, then visit the generated URL and log into `/admin/login` to
   change the default password immediately.

## Security Notes for Production

Before deploying this publicly:

1. Change the default admin password immediately.
2. Set a strong, random `SESSION_SECRET` in `.env` (not the default dev value in `server.js`).
3. Serve over HTTPS and set `cookie.secure: true` in the session config in `server.js`.
4. Consider adding rate-limiting to `/admin/login` and `/contact` to deter brute-force/spam.
5. Back up `database/siali.db` regularly — it's a single file, so this is easy (just copy it).

## What Changed From the Static Site

- All six pages are now server-rendered from the database instead of hand-edited HTML.
- The contact form actually does something (saves to DB) instead of being decorative.
- Site-wide contact details are edited once in Admin → Site Settings instead of
  being hand-copied across six footer blocks.
- Added full admin authentication, content management, image uploads, and
  enquiry tracking — none of which existed in the static version.
- Carried forward the CSS bug fixes from the earlier review (gold subtitle
  specificity fix, missing `.features-container` styles, `.mission` card
  contrast, and the markdown-fence cleanup in `contact.html`'s original source).
