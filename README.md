# Smart Farmer Marketplace

A small monorepo for a Smart Farmer Marketplace app built with Express + Prisma on the backend and Next.js on the frontend.

## Getting started

1. Install dependencies:
   npm install
2. Start the development servers:
   npm run dev
3. Open:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000

## Database

The backend uses Prisma with a SQLite database by default.

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

## Scripts

- `npm run dev` - run backend and frontend together
- `npm run dev:backend` - run only the backend
- `npm run dev:frontend` - run only the frontend
