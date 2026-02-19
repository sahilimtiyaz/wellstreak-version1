# Well Streak AI

B2B SaaS AI workforce automation platform built with Next.js App Router, Supabase, OpenAI, Razorpay, and deployed on Vercel.

## Product Scope

- Structured AI employees: `sales`, `support`, `hr`
- Step-based onboarding and company setup
- AI training with controlled knowledge blocks
- Multi-platform integration model (webchat now, social channels phased)
- SaaS billing with trial + referral system
- Company-scoped analytics and operational dashboard

## Tech Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind CSS
- Backend: Next.js API routes
- Database/Auth: Supabase PostgreSQL + Supabase Auth
- LLM: OpenAI API (`/api/ai/message`)
- Billing: Razorpay create-order/verify/webhook routes
- Deployment: Vercel

## Environment Variables

Create `.env.local` with:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Database Setup

Run `supabase/schema.sql` in the Supabase SQL editor.

Key tables:
- `users`
- `companies`
- `onboarding_profiles`
- `employees`
- `employee_training`
- `integrations`
- `conversations`
- `subscriptions`
- `referrals`

## API Blueprint Implemented

### Company
- `POST /api/company/create`
- `GET /api/company/me`
- `PUT /api/company/update`

### Users
- `POST /api/users/create`

### Employees
- `POST /api/employees/create`
- `GET /api/employees/list`
- `PUT /api/employees/update`
- `DELETE /api/employees/delete`

### Training
- `POST /api/training/add`
- `GET /api/training/list`
- `DELETE /api/training/remove`

### AI Engine
- `POST /api/ai/message`

### Integrations
- `POST /api/integrations/connect`
- `GET /api/integrations/list`
- `PUT /api/integrations/toggle`

### Payments
- `POST /api/payments/create-order`
- `POST /api/payments/verify`
- `POST /api/payments/webhook`
- `POST /api/razorpay/create-order` (legacy compatibility)

### Referral
- `GET /api/referral/my-code`
- `GET /api/referral/stats`

### Analytics
- `GET /api/analytics/summary`
- `GET /api/analytics/conversations`
- `GET /api/analytics/usage`

## Run Locally

```bash
npm install
npm run dev
```

## Notes

- Vercel deployment assumptions are preserved.
- Replace demo company header logic (`x-company-id`) with real session-derived tenancy middleware before production launch.

