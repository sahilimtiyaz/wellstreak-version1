# Well Streak AI Go-Live Checklist

Use this as a strict pass/fail gate before accepting paid active users.

## Release Info
- Date:
- Release tag/commit:
- Environment: production
- Owner:
- QA lead:

## Gate A (No-Go): Must pass 100%

| # | Item | Status (Pass/Fail) | Evidence | Owner |
|---|------|--------------------|----------|-------|
| A1 | All exposed secrets rotated (Supabase service key, Razorpay secret, OpenAI keys, webhook secrets) |  |  |  |
| A2 | Vercel production env correct (`APP_ENV=production`, `ENFORCE_ACCESS_TOKEN=true`, `ENFORCE_HTTPS=true`, domain URLs) |  |  |  |
| A3 | Supabase Auth URL and callback configured (`https://wellstreakai.com`, `/auth/callback`) |  |  |  |
| A4 | Full schema applied with zero SQL errors |  |  |  |
| A5 | No permissive `allow_all_*` policies remain |  |  |  |
| A6 | RLS enabled for all app tables |  |  |  |
| A7 | `on_auth_user_sync` trigger exists and writes to `public.users` |  |  |  |
| A8 | Cross-tenant isolation verified (User A cannot access User B data) |  |  |  |
| A9 | Razorpay live flow works end-to-end (order -> payment -> verify -> subscription update) |  |  |  |
| A10 | Webhooks are idempotent (duplicate events do not double-apply) |  |  |  |
| A11 | Inactive subscriptions are blocked and routed to billing |  |  |  |
| A12 | Legal pages complete and linked (Privacy, Terms, DPA, Cookie, Refund, Security, Contact) |  |  |  |

## Gate B (Launch Week): Must pass before scale

| # | Item | Status (Pass/Fail) | Evidence | Owner |
|---|------|--------------------|----------|-------|
| B1 | Signup/login works (Email, Google, GitHub, Facebook) |  |  |  |
| B2 | Existing users login directly to dashboard (no onboarding loop) |  |  |  |
| B3 | Trial flow works (7-day countdown, first-time only, expiry lock) |  |  |  |
| B4 | Hire -> Train -> Test -> Integrate flow passes |  |  |  |
| B5 | AI fallback works (no raw provider errors exposed) |  |  |  |
| B6 | Support ticket create/list works |  |  |  |
| B7 | Analytics and billing pages load under target latency |  |  |  |
| B8 | Monitoring/alerts enabled (Sentry or equivalent) |  |  |  |
| B9 | Backup + restore drill completed and documented |  |  |  |
| B10 | `/admin` restricted to `super_admin` role only |  |  |  |

## SQL Verification (Supabase SQL Editor)

```sql
-- Trigger exists
select tgname from pg_trigger where tgname='on_auth_user_sync';

-- Permissive policies should be zero
select count(*) as allow_all_policies
from pg_policies
where policyname like 'allow_all%';

-- RLS enabled status
select tablename, rowsecurity
from pg_tables
where schemaname='public'
order by tablename;

-- Helper functions exist
select proname from pg_proc
where proname in ('current_company_id','is_super_admin');
```

## Smoke Tests (Production)

| Test | Expected | Status | Evidence |
|------|----------|--------|----------|
| Signup -> onboarding -> dashboard | Success, no loops |  |  |
| Login existing user | Dashboard direct |  |  |
| Hire employee | Agent created + channels saved |  |  |
| Train employee | Profile/knowledge saved |  |  |
| AI chat | Response with fallback safety |  |  |
| Billing payment | Verify success + subscription active |  |  |
| Expired subscription | Feature lock + billing redirect |  |  |

## Final Release Decision
- Gate A complete: Yes / No
- Gate B complete: Yes / No
- Approved for paid users: Yes / No
- Approved by:
- Timestamp: