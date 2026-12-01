# Admin Panel & Supabase CMS Setup Guide

This portfolio uses **Next.js App Router** on Vercel backed by **Supabase** (Postgres + Auth + Storage) with Row Level Security (RLS), `httpOnly` cookie sessions, Zod input/URL validation, and on-demand ISR cache revalidation (`revalidateTag` / `revalidatePath`).

When Supabase environment variables are absent or unreachable, the public site renders cleanly from the static fallback in `lib/fallback-content.js`.

---

## 1. Create the Supabase Project

1. Go to [supabase.com](https://supabase.com) and click **New project**.
2. Choose your organization, set a project name and strong database password, and select your closest region.
3. Once provisioned, open **Project Settings → API** and copy:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon / public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role key** (`SUPABASE_SERVICE_ROLE_KEY` — keep secret, never prefix with `NEXT_PUBLIC_`)

---

## 2. Run the SQL Migrations

Open **SQL Editor** in your Supabase dashboard and execute these two migration files in order:

1. [`supabase/migrations/202612010001_portfolio_cms_schema.sql`](supabase/migrations/202612010001_portfolio_cms_schema.sql)  
   Creates all 11 section tables + `site_settings`, `admin_allowlist`, `contact_inquiries`, `admin_audit_logs`, `order_index` indexes, and `updated_at` triggers.
2. [`supabase/migrations/202612010002_rls_and_storage.sql`](supabase/migrations/202612010002_rls_and_storage.sql)  
   Enables Row Level Security (`anon` can read `published = true` only; writes require authenticated allowlisted admin), sets up `public.is_admin_user()`, and creates the `portfolio-media` public Storage bucket (5 MB max, JPEG/PNG/WebP).

---

## 3. Configure Environment Variables

Copy `.env.example` to `.env.local` for local development:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_EMAILS=bilalfaheem47@gmail.com
```

> `ADMIN_EMAILS` supports a comma-separated list of authorized admin email addresses.

---

## 4. Seed Initial Portfolio Content

Run the idempotent seed script once from the repository root:

```bash
node scripts/seed.mjs
```

This imports all existing copy, stats, AI receptionist pathways/industries, About portrait, Expertise pillars, Projects, Clients, Services, Experience, Stack, Credentials, Contact links, Site Settings, and syncs `ADMIN_EMAILS` into `public.admin_allowlist`.

---

## 5. Create Your Admin User in Supabase Auth

1. In Supabase Dashboard, go to **Authentication → Users**.
2. Click **Add user → Create new user**.
3. Enter the exact email listed in `ADMIN_EMAILS` and set a strong password (check **Auto Confirm User**).
4. Optional (Magic Link): Under **Authentication → URL Configuration**, add `https://your-domain.vercel.app/admin/login` and `http://localhost:3000/admin/login` to **Redirect URLs**.

Sign in locally at `http://localhost:3000/admin/login`. (`/admin` is blocked from search indexing via `robots.txt` and `X-Robots-Tag: noindex, nofollow` and is never linked from the public navigation.)

---

## 6. Deploy to Vercel

1. In Vercel **Project → Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_EMAILS`
2. Trigger a deployment from GitHub. All subsequent edits saved in `/admin` immediately call `revalidateTag` and `revalidatePath` so the live site updates in seconds without redeploying.

---

## 7. How to Add a New Section Field Later

1. **Migration**: Add a new `ALTER TABLE public.<section_table> ADD COLUMN <field_name> ...;` migration SQL file and run it in Supabase SQL Editor.
2. **Validation (`lib/validation.js`)**: Add `<field_name>` to the matching Zod schema in `SECTION_SCHEMA_MAP` (use `requiredSafeUrlSchema` or `optionalSafeUrlSchema` for any link).
3. **Fallback (`lib/fallback-content.js`)**: Add the default value to `FALLBACK_CONTENT`.
4. **Admin Editor (`app/admin/components/RecordEditor.jsx`)**: Add the input, `<LinkField>`, or `<ImageUploadField>` inside the table block.
5. **Frontend (`app/page.jsx`)**: Render `{section.field_name}` safely via React JSX (or `normalizeUrl(...)` for links).
