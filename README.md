# Online News Portal — The Daily Chronicle

A full-stack **Online News Portal** web application migrated to **Next.js (App Router)**, **Node.js (Express)**, and **Prisma ORM with Neon PostgreSQL**.

---

## 1. Technology Stack

- **Frontend (`frontend/`):** Next.js 15 (App Router), React 19, TypeScript, Lucide Icons, custom Editorial Newspaper CSS (`#FFFFFF`, `#0B2545`, `#C8102E`)
- **Backend (`backend/`):** Node.js (ESM), Express, JWT HttpOnly cookie authentication, `bcryptjs` password hashing, `multer` multipart image uploads
- **Database (`backend/prisma/`):** PostgreSQL hosted on **Neon**, managed via **Prisma ORM**

---

## 2. Project Folder Structure

```text
online_news_portal/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              # Neon PostgreSQL Prisma schema
│   │   └── seed.js                    # Idempotent seed script (users, categories, news, comments, notifications)
│   ├── public/images/                 # Sample SVGs & uploaded article images
│   ├── src/
│   │   ├── lib/prisma.js              # PrismaClient singleton
│   │   ├── middleware/
│   │   │   ├── auth.js                # JWT HttpOnly cookie & role-based guards
│   │   │   └── upload.js              # Multer 5 MB image upload middleware
│   │   ├── routes/
│   │   │   ├── auth.routes.js         # /api/auth/register, login, logout, me
│   │   │   ├── public.routes.js       # /api/news, categories, comments, notifications
│   │   │   ├── reporter.routes.js     # /api/reporter/dashboard, news CRUD
│   │   │   └── admin.routes.js        # /api/admin/dashboard, moderation, users, categories, notifications
│   │   ├── utils/
│   │   │   ├── password.js            # bcryptjs + legacy PBKDF2 hash verification
│   │   │   └── validators.js          # Validation & serialization helpers
│   │   ├── app.js                     # Express app configuration
│   │   └── server.js                  # HTTP server entry point (port 5000)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/images/                 # Static sample article illustrations
│   ├── src/
│   │   ├── app/                       # Next.js App Router pages (Home, News Detail, Search, Notifications, Login, Register, Dashboards)
│   │   ├── components/                # Shared shell, NewsCard, CommentSection, Auth & Dashboard client components
│   │   ├── lib/                       # Client & Server API helpers
│   │   └── types/portal.ts            # TypeScript interfaces
│   ├── .env.example
│   ├── next.config.mjs                # Rewrites /api/* and /images/uploads/* to Node.js backend
│   ├── tsconfig.json
│   └── package.json
└── README.md
```

---

## 3. Database Schema (`backend/prisma/schema.prisma`)

Models mapped to PostgreSQL tables:
- `User` (`Users`): `user_id`, `name`, `email`, `username`, `password`, `role` (`user` | `reporter` | `admin`)
- `Category` (`Categories`): `category_id`, `category_name`
- `News` (`News`): `news_id`, `title`, `content`, `author_id`, `category`, `image`, `date`, `status` (`Pending` | `Approved` | `Published` | `Rejected`)
- `Comment` (`Comments`): `comment_id`, `user_id`, `news_id`, `comment`, `date`
- `Notification` (`Notifications`): `notification_id`, `user_id` (nullable for Breaking broadcasts), `message`, `date`, `status` (`Unread` | `Read`)

---

## 4. Demo Login Credentials

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Approve/reject/publish articles, manage users, categories, comments, send notifications |
| **Reporter** | `reporter` | `reporter123` | Submit articles with images, edit pending/rejected drafts, track approval status |
| **Reporter 2** | `priya_rep` | `reporter123` | Second seeded reporter account |
| **User (Reader)** | `user` | `user123` | Browse published news, search & filter, comment on articles, view notifications |

---

## 5. Setup & Run Instructions

### Prerequisites
- **Node.js 20+** and **npm**
- A **Neon PostgreSQL** project/database connection string

### Step 1: Configure & Start the Backend (`backend/`)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and paste your Neon connection strings:
- `DATABASE_URL`: your Neon pooled connection string (`?sslmode=require`)
- `DIRECT_URL`: your Neon direct (non-pooler) connection string (`?sslmode=require`)
- `JWT_SECRET`: a strong random string

Then install dependencies, push the Prisma schema to Neon, seed demo data, and start the backend:

```bash
npm install
npm run prisma:generate
npm run prisma:push
npm run db:seed
npm run dev
```

The Node.js API runs at **`http://localhost:5000`**.

### Step 2: Configure & Start the Frontend (`frontend/`)

Open a second terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.
