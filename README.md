# ⚡ MATRIX — LinkedIn Client Management Platform

A premium, full-stack LinkedIn client management system built with React, Node.js, Express, and PostgreSQL.

## Features

- 🔐 JWT Authentication (admin-only)
- 👥 Client Management with LinkedIn profiles
- 📝 Post Management with media upload
- 🗓️ Content Calendar (FullCalendar with drag-and-drop)
- 📊 Performance Analytics (Chart.js visualizations)
- 📈 Post-Level Analytics with engagement rate
- 🏷️ Content Tagging & Performance Analysis
- 📂 Content Library (captions, hooks, hashtags)
- 🧾 Task Management per client
- 🔔 Smart Alerts (inactive clients, missing posts)
- 📄 PDF Report Generation
- 🔍 Search & Filtering across all data

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 16

### Setup

```bash
# 1. Install dependencies
cd client && npm install
cd ../server && npm install

# 2. Configure environment
# Edit server/.env with your database URL

# 3. Run migrations & seed
cd server && npm run setup

# 4. Start dev servers
cd server && npm run dev    # Port 3001
cd client && npm run dev    # Port 5173
```

### Login
- Email: `byanmolmishra@gmail.com`
- Password: `khushikween`

## Deployment

### Backend → Render (Free)
1. Push to GitHub
2. Create a Web Service on [render.com](https://render.com)
3. Connect your repo, set root directory to `server`
4. Build command: `npm install`
5. Start command: `node src/index.js`
6. Add environment variables: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_EXPIRES_IN`, `FRONTEND_URL`
7. Create a PostgreSQL database on Render and link it

### Frontend → Vercel (Free)
1. Import repo on [vercel.com](https://vercel.com)
2. Set root directory to `client`
3. Add env `VITE_API_URL=https://your-render-url.onrender.com/api`
4. Deploy

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3 |
| Charts | Chart.js, react-chartjs-2 |
| Calendar | FullCalendar |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Auth | JWT + bcrypt |
| PDF | jsPDF |

---

Built with ⚡ by Matrix
