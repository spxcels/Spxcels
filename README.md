# Spxcels

> An open-source platform for structured consumer technology information.

Spxcels is a modern full-stack TypeScript monorepo for collecting, organizing, managing, and publishing structured product information.

The platform combines a public website, admin dashboard, backend services, and automation tools into a single scalable ecosystem. Although the current focus is smartphones, the architecture is designed to support many categories including laptops, tablets, desktop components, wearables, and more.

---

## ✨ Features

- 🌐 Modern public website
- 🛠 Powerful admin dashboard
- ⚙️ RESTful public API
- 🤖 Automated data collection pipeline
- 📝 Manual specification review workflow
- 📸 Cloud-based media management
- 🔍 Advanced search system
- ⚖ Product comparison
- 📦 Shared database package
- 🏗 Modular TypeScript architecture

---

## 🚧 Current Status

### ✅ Completed

- Authentication
- Brand Management
- Phone Model Management
- Phone Specifications
- Specification Organizer
- Card Image Upload
- Public API
- Search System
- Shared Database Package
- Monorepo Architecture

### 🚧 In Progress

- Media Management
- Automation Engine
- Public Website
- Product Comparison
- Documentation

### 📌 Planned

- Laptop Database
- Desktop PC Database
- CPU Database
- GPU Database
- RAM Database
- Storage Database
- Tablet Database
- Smartwatch Database
- AI Features

---

# 🏛 Architecture

Spxcels is built as a production-ready TypeScript monorepo.

```
                    Users
                      │
          ┌───────────┴───────────┐
          │                       │
     Public Website         Admin Dashboard
          │                       │
          └───────────┬───────────┘
                      │
              Backend Services
                      │
          ┌───────────┴───────────┐
          │                       │
       PostgreSQL            Cloudinary
```

---

# 📦 Applications

| Application        | Description                                |
| ------------------ | ------------------------------------------ |
| **web**            | Public website built with Next.js          |
| **admin-frontend** | Internal admin dashboard                   |
| **admin-backend**  | Administration API and automation services |
| **public-api**     | Public REST API                            |

---

# 📂 Project Structure

```
spxcels/
│
├── apps/
│   ├── web/
│   ├── admin-frontend/
│   ├── admin-backend/
│   └── public-api/
│
├── packages/
│   ├── db/
│   └── shared/
│
├── README.md
├── LICENSE
└── CONTRIBUTING.md
```

---

# 🚀 Tech Stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion

## Admin Dashboard

- React
- Vite
- TypeScript
- Tailwind CSS
- shadcn/ui

## Backend

- NestJS
- Prisma ORM
- PostgreSQL
- JWT Authentication
- Cloudinary
- Socket.IO

## Shared

- PNPM Workspaces
- TypeScript
- ESLint
- Prettier

---

# ⚙️ Prerequisites

Before getting started, make sure you have installed:

- Node.js 22+
- PNPM
- PostgreSQL
- Git

---

# 🚀 Getting Started

Clone the repository

```bash
git clone https://github.com/<your-username>/spxcels.git

cd spxcels
```

Install dependencies

```bash
pnpm install
```

---

# 🔑 Environment Variables

Each application contains its own `.env.example`. Copy the relevant file(s) before running the project.

The database package reads **`packages/db/.env`** for Prisma commands and database scripts. The admin bootstrap variables are used only by the explicit first-administrator bootstrap command; they are not runtime login credentials.

Example:

```env
DATABASE_URL=

JWT_SECRET=

CLOUDINARY_CLOUD_NAME=

CLOUDINARY_API_KEY=

CLOUDINARY_API_SECRET=

# packages/db/.env only — first-admin bootstrap
ADMIN_EMAIL=

ADMIN_PASSWORD=

ADMIN_NAME=
```

`ADMIN_NAME` is optional. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are required for `pnpm bootstrap:admin`. No default credentials are provided.

Never commit real credentials. Production deployments should provide `DATABASE_URL` and the admin bootstrap values through the deployment environment, not by copying a development `.env` file.

---

# 🗄 Database

The database package loads `packages/db/.env`. Run the commands below from the repository root.

Generate Prisma Client:

```bash
pnpm generate
# or: pnpm prisma generate
```

Run development migrations:

```bash
pnpm migrate:dev
# or: pnpm prisma migrate dev
```

> `migrate dev` is for local development only. Never run it against production.

Run production migrations:

```bash
pnpm migrate:deploy
# or: pnpm prisma migrate deploy
```

Seed application/demo data:

```bash
pnpm seed
# or: pnpm prisma db seed
```

This seeds `AdminConfig` and default phone/brand data only. It never creates, resets, or modifies administrator accounts. It can overwrite existing `AdminConfig` and phone seed values.

## First Administrator Bootstrap

Bootstrap is explicit and separate from application-data seeding.

1. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `ADMIN_NAME` in `packages/db/.env`.
2. Use a unique password with at least 12 characters and at least three of: lowercase letters, uppercase letters, numbers, symbols.
3. Run:

```bash
pnpm bootstrap:admin
```

Bootstrap behavior:

- It creates the first administrator only when no administrator exists.
- If the specified administrator already exists, nothing is changed.
- If a different administrator already exists, bootstrap refuses to create a second account and exits with an error.
- Changing `ADMIN_EMAIL` does not delete or rename an older administrator.
- Missing, weak, or whitespace-only bootstrap credentials fail safely.
- No default credentials are used or logged.
- Bootstrap is a CLI-only operation. No admin registration or admin-management HTTP endpoint exists.

The seed and bootstrap commands use `tsx` from the database package's devDependencies. If a production image installs only production dependencies, include `tsx` in that image or run bootstrap from a controlled build environment.

Do not run seeds or bootstrap against a production database unless you explicitly intend to do so.

---

# ▶ Running Applications

## Public Website

```bash
pnpm --filter web dev
```

## Admin Frontend

```bash
pnpm --filter admin-frontend dev
```

## Admin Backend

```bash
pnpm --filter admin-backend start:dev
```

## Public API

```bash
pnpm --filter public-api start:dev
```

---

# 🧪 Testing

Backend

```bash
pnpm --filter admin-backend test
```

Database package

```bash
pnpm --filter @spxcel/db test
```

---

# 📦 Deployment

Suggested deployment architecture

| Service        | Platform               |
| -------------- | ---------------------- |
| Web            | Vercel                 |
| Admin Frontend | Vercel                 |
| Admin Backend  | Railway / Render / VPS |
| Public API     | Railway / Render / VPS |
| Database       | PostgreSQL             |
| Media          | Cloudinary             |

Production deployments must use `pnpm migrate:deploy` (or `pnpm prisma migrate deploy`). Never run `migrate dev` against production.

---

# 🎯 Vision

Spxcels aims to become an open platform for structured consumer technology information.

Future product categories include:

- Smartphones
- Tablets
- Laptops
- Desktop PCs
- CPUs
- GPUs
- RAM
- Storage
- Monitors
- Wearables
- Accessories

The long-term goal is to build a scalable ecosystem that provides reliable product data through automation, manual review, and public APIs.

---

# 🛣 Roadmap

- [x] Monorepo Architecture
- [x] Admin Authentication
- [x] Brand Management
- [x] Phone Models
- [x] Phone Specifications
- [x] Specification Organizer
- [x] Card Image Upload
- [x] Public API
- [x] Search
- [ ] Media Management
- [ ] Automation Engine
- [ ] Public Website
- [ ] Product Comparison
- [ ] Laptop Support
- [ ] Desktop Components
- [ ] AI Features

---

# 🤝 Contributing

Contributions of any size are welcome.

If you'd like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your changes.
5. Open a Pull Request.

Please read **CONTRIBUTING.md** before submitting a pull request.

---

# 📄 License

This project is licensed under the MIT License.

See the **LICENSE** file for details.

---

# ❤️ Support

If you find this project useful, consider giving it a ⭐ on GitHub.

It helps others discover the project and motivates future development.
