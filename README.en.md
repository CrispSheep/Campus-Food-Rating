# Campus Cafeteria Rating System

English | [简体中文](./README.md)

A web app for rating campus cafeteria shops and dishes. Supports multi-building/multi-area structure, user submissions with admin review, image uploads, comments, search, message board, tipping, dark mode, and mobile-friendly UI.

## ✨ Features

- **Hierarchical locations**: Building → Area (e.g. Red Building → 1st Floor / 2nd Floor)
- **Shop ratings**: 1-5 stars + comments + shop photo
- **Dish management**: each shop can list dishes, rated independently, with price and flavor tags
- **User submissions**: anonymous users can submit shops/dishes; admins review before publishing
- **Image upload**: auto-converted to WebP, resized to 1280px / 80% quality
- **Global search**: search shops and dishes by name, description, or flavor
- **Sort & filter**: by rating / review count / newest
- **Message board**: users can leave messages; admins can pin/delete
- **Tipping**: admin uploads a QR code; frontend shows a tip page
- **Dark mode**: one-click toggle
- **Responsive UI**: desktop sidebar + mobile drawer + bottom tab bar
- **Admin dashboard**: review, CRUD, comment moderation, message board, sensitive word management, system settings, password change

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 + React 18 + TypeScript + shadcn/ui + Tailwind CSS + Font Awesome
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite (better-sqlite3, WAL mode)
- **Image processing**: sharp (auto compression + WebP conversion)
- **Auth**: JWT + bcrypt (admin only; public users don't need accounts)

## 🚀 Quick Start

### Requirements

- Node.js ≥ 18
- npm

### Install

```bash
# Backend
cd backend
npm install
cp .env.example .env   # tweak as needed

# Frontend
cd ../frontend
npm install
```

### Run in development

```bash
# Terminal 1: backend (port 4001)
cd backend && npm run dev

# Terminal 2: frontend (port 4000)
cd frontend && npm run dev
```

Or use the one-liner scripts:
- Windows: `start.bat`
- Linux / macOS: `./start.sh`

### Access

- Frontend: http://localhost:4000
- API: http://localhost:4001
- Admin: http://localhost:4000/admin/login (default `admin` / `admin123` — **change immediately after first login**)

## 📦 Production Deployment

### 1. Server requirements

- Linux + Node.js ≥ 18
- ≥ 1GB RAM recommended
- Reverse proxy (Nginx or Caddy) + HTTPS certificate

### 2. Configure environment variables

`backend/.env` (**don't commit to git**):

```bash
NODE_ENV=production
PORT=4001

# Required: JWT secret (≥32-char random string)
# Generate: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=<your-random-string>

# Required: CORS allowed origins (comma-separated)
CORS_ORIGINS=https://food.yourschool.edu

# Required in production: admin password (≥8 chars, letters + digits)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<strong-password>
```

### 3. Build

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

### 4. Run with PM2

```bash
npm install -g pm2

# Start both processes
pm2 start ecosystem.config.js --env production

# Check status
pm2 status

# Tail logs
pm2 logs

# Auto-start on boot
pm2 startup
pm2 save
```

### 5. Nginx reverse proxy (example)

```nginx
server {
    listen 80;
    server_name food.yourschool.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name food.yourschool.edu;

    ssl_certificate     /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    client_max_body_size 12M;

    # Frontend
    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Backend API
    location /api/ {
        proxy_pass http://127.0.0.1:4001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # User-uploaded images
    location /uploads/ {
        proxy_pass http://127.0.0.1:4001;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 6. Database backups (recommended)

```bash
# One-off backup
cd backend && npm run backup

# Auto-backup at 3 AM daily (cron)
crontab -e
# Add:
# 0 3 * * * cd /path/to/school_food/backend && /usr/bin/node scripts/backup.js >> ../logs/backup.log 2>&1
```

Backups are kept for 14 days under `backend/data/backups/`.

## 🔒 Security

- ✅ Parameterized SQL everywhere — no SQL injection
- ✅ Image upload: sharp validates magic bytes, in-memory buffering, random filenames, WebP conversion
- ✅ Rate-limited rating: same IP can't re-rate same shop/dish within 24h
- ✅ Login throttling: max 10 failed attempts per IP per 15 minutes
- ✅ Upload throttling: max 10 uploads per IP per minute
- ✅ Message throttling: max 1 message per IP per minute
- ✅ JSON body limit: 1MB
- ✅ Helmet security headers (CSP, clickjacking, MIME sniffing, etc.)
- ✅ JWT_SECRET enforcement: process exits if not configured in production
- ✅ ADMIN_PASSWORD enforcement: process exits if not set in production
- ✅ CORS_ORIGINS warning in production when not configured
- ✅ CORS allowlist (production must set `CORS_ORIGINS`)
- ✅ Comment/message sensitive-word filtering + length limits
- ✅ Sensitive words managed via admin panel, with one-click scan & clean
- ✅ bcrypt password hashing (cost=10)
- ✅ Password policy: minimum 8 characters, must contain letters and digits
- ✅ Input length validation: shop/dish name ≤ 50 chars, description ≤ 500 chars, message ≤ 300 chars

## 🗂️ Project Structure

```
school_food/
├── backend/                    # Express backend
│   ├── src/
│   │   ├── routes/             # API routes
│   │   │   ├── areas.ts        # Area CRUD
│   │   │   ├── buildings.ts    # Building CRUD
│   │   │   ├── shops.ts        # Shop CRUD + ratings
│   │   │   ├── dishes.ts       # Dish CRUD + ratings
│   │   │   ├── ratings.ts      # Rating/comment management
│   │   │   ├── auth.ts         # Admin auth
│   │   │   ├── upload.ts       # Image upload
│   │   │   ├── search.ts       # Global search
│   │   │   ├── messages.ts     # Message board
│   │   │   ├── settings.ts     # System settings (tip QR code)
│   │   │   └── sensitive.ts    # Sensitive word management
│   │   ├── middleware/         # JWT auth
│   │   ├── utils/              # IP / sensitive-word helpers
│   │   └── db.ts               # SQLite init + migrations
│   ├── data/                   # DB file + backups
│   ├── uploads/                # User-uploaded images
│   ├── scripts/backup.js       # Backup script
│   └── .env.example
│
├── frontend/                   # Next.js frontend
│   └── src/
│       ├── app/                # App Router pages
│       │   ├── page.tsx        # Home
│       │   ├── area/[id]/      # Area detail
│       │   ├── shop/[id]/      # Shop detail
│       │   ├── dish/[id]/      # Dish detail
│       │   ├── search/         # Search page
│       │   ├── submit/         # Submit shop
│       │   ├── messages/       # Message board
│       │   ├── tip/            # Tip page
│       │   └── admin/          # Admin dashboard
│       │       ├── login/
│       │       ├── dashboard/
│       │       ├── shops/
│       │       ├── dishes/
│       │       ├── areas/
│       │       ├── comments/
│       │       ├── messages/
│       │       ├── settings/
│       │       ├── sensitive/
│       │       └── password/
│       ├── components/         # Reusable components
│       └── lib/                # API client + helpers
│
├── ecosystem.config.js         # PM2 config
├── start.bat / start.sh        # Dev start scripts
└── README.md
```

## 📡 API Cheatsheet

See `routes/*.ts` for full details. Key endpoints:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/buildings` | List buildings (with nested areas) |
| GET | `/api/areas/:id/shops` | Approved shops in an area |
| GET | `/api/shops/:id` | Shop detail + first 10 comments |
| GET | `/api/shops/:id/ratings?offset=10` | Paginated comments |
| POST | `/api/shops` | Submit new shop (pending review) |
| POST | `/api/ratings/:id` | Submit shop rating |
| GET | `/api/dishes/shop/:id` | List dishes in a shop |
| GET | `/api/dishes/:id` | Dish detail |
| POST | `/api/dishes/:id/ratings` | Submit dish rating |
| GET | `/api/search?q=` | Global search |
| GET | `/api/messages` | List messages |
| POST | `/api/messages` | Post a message |
| GET | `/api/settings/tip` | Get tip QR code |
| POST | `/api/upload` | Upload image |
| POST | `/api/auth/login` | Admin login |
| POST | `/api/auth/change-password` | Change password (auth required) |

## 🤝 Contributing

Issues and PRs welcome.

## 📄 License

MIT
