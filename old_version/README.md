# MaintainIQ — AI-Powered QR Maintenance & Asset History Platform

> **SMIT Final Hackathon | Track B | Batch 18-20**

---

## 🚀 Live Demo
- **App URL:** [Deploy on Vercel — add link here]
- **Admin Login:** `admin@maintainiq.com` / `Admin@1234`
- **Technician:** `tech@maintainiq.com` / `Tech@1234`

---

## 📋 Project Description

MaintainIQ is a professional maintenance-management platform that gives every physical asset a digital identity, a QR-accessible public page, an issue-reporting workflow, and a permanent service history.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES Modules) |
| Backend (BaaS) | Supabase (PostgreSQL + Auth + Storage + Edge Functions) |
| AI Triage | Supabase Edge Function → Google Gemini API |
| QR Generation | QRCode.js (CDN) |
| Deployment | Vercel |

---

## ✨ Features

### Core
- ✅ Authentication with role-based access (Admin / Technician / Reporter)
- ✅ Asset registration with unique auto-generated codes
- ✅ QR code generation, download, copy link, print label
- ✅ Public asset page (no login required, safe data only)
- ✅ Issue reporting workflow (public-facing)
- ✅ **AI Issue Triage** — Gemini AI structures raw complaints
- ✅ Maintenance workflow with status transitions
- ✅ Evidence upload (images/videos)
- ✅ Permanent asset history timeline
- ✅ Dashboard with stats, recent issues
- ✅ Search and filter on all list pages

### AI Integration
- Converts natural language complaint → structured issue (title, category, priority, causes, checks)
- User can review and edit AI suggestions before submitting
- API key stored server-side in Supabase Edge Function (never exposed in frontend)
- Graceful fallback if AI is unavailable

---

## 📁 Project Structure

```
maintainiq/
├── index.html              ← Login / Register
├── dashboard.html          ← Admin Dashboard
├── assets.html             ← Asset List + Create
├── asset-detail.html       ← Asset Detail + QR
├── public-asset.html       ← Public Page (no login)
├── report-issue.html       ← Public Issue Report + AI
├── issues.html             ← Issues List
├── issue-detail.html       ← Issue + Maintenance Workflow
├── css/
│   └── main.css            ← Design system
├── js/
│   ├── supabase-client.js  ← Supabase init
│   ├── auth.js             ← Auth utilities
│   ├── data.js             ← All DB operations
│   └── ui.js               ← Shared UI helpers
├── supabase/
│   └── functions/
│       └── ai-triage/
│           └── index.ts    ← Gemini AI Edge Function
├── database.sql            ← Full DB schema + seed
└── README.md
```

---

## ⚙️ Setup Instructions

### 1. Supabase Setup
1. Create project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste and run `database.sql`
3. Go to **Storage** → create bucket named `evidence` (public)
4. Copy **Project URL** and **anon key** from Settings → API

### 2. Configure App
Open `js/supabase-client.js` and set:
```js
const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
const SUPABASE_ANON_KEY = 'your_anon_key';
```

### 3. Deploy AI Edge Function
```bash
# Install Supabase CLI
npm install -g supabase

# Login and link project
supabase login
supabase link --project-ref YOUR_PROJECT_ID

# Set Gemini API key
supabase secrets set GEMINI_API_KEY=your_gemini_key

# Deploy function
supabase functions deploy ai-triage
```

### 4. Create Demo Users
In Supabase Dashboard → **Authentication → Users** → Invite:
- `admin@maintainiq.com` → after signup, set role to `admin` in profiles table
- `tech@maintainiq.com` → set role to `technician`

### 5. Deploy Frontend
```bash
# Push to GitHub, then:
# vercel.com → Import → Select repo → Deploy
```

---

## 🗃️ Database Schema

Tables: `profiles`, `assets`, `issues`, `asset_history`

See `database.sql` for full schema with RLS policies.

---

## 🤖 AI Declaration

This project uses:
- **Google Gemini API** for AI Issue Triage (server-side via Supabase Edge Function)
- **Antigravity AI assistant** helped with code scaffolding and structure

All code was reviewed, understood, and integrated by the student. Live evaluation can be demonstrated with full code ownership.

---

## 📊 Asset Status Flow

```
New Issue Submitted      → Issue Reported
Technician Inspects      → Under Inspection
Repair Begins            → Under Maintenance
Maintenance Complete     → Operational
Critical Safety Issue    → Out of Service
Permanently Removed      → Retired
```

---

*Built for SMIT Final Hackathon 2024 | MaintainIQ | Track B*
