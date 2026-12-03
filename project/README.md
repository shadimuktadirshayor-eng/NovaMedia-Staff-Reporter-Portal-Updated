# NovaMedia Staff & Reporter Portal

A bilingual (Bangla-first) staff and reporter management portal built with React, TypeScript, Tailwind CSS and Supabase.

## What this is

This is **not a public news website**. It provides:

- Reporter registration and application tracking
- Admin application review, approval, rejection and suspension
- Staff directory and invited editor/admin accounts
- Admin overview, audit log and account controls
- Reporter profile, press ID card PDF and secure QR verification
- Internal reporter submissions and an editor review queue
- Bangla/English interface with responsive public and dashboard layouts

## Setup

See [SETUP-AND-MIGRATION.md](./SETUP-AND-MIGRATION.md) for Supabase setup, migration order, first-admin bootstrap and Vercel deployment.

Create a `.env` file from `.env.example` and add only the Supabase project URL and anon key. Never expose a service-role key in the browser.

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
```
