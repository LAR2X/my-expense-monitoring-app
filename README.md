# Pocketwise

A mobile-friendly income and expense tracker built with Ionic React, Tailwind CSS, and Supabase.

## Run locally

```sh
npm install
npm run dev
```

Without Supabase credentials, Pocketwise opens in demo mode with sample transactions. New and deleted demo transactions are saved in this browser only.

## Connect Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env` and fill in the project URL and anon/publishable key from your Supabase project settings.
4. In Supabase Authentication settings, enable email/password sign-in and configure email confirmation to match your preference.
5. Restart the dev server. Pocketwise will show login and account creation, then sync each signed-in user's transactions and profile.

Signed-in users can edit their display name and preferred currency from the profile button. Password resets are sent by email. Profile and transaction rows are protected by row-level security.

Never put a Supabase service role key in this client app. The database schema enables row-level security and limits each signed-in user to their own transactions.

## Build

```sh
ionic build
```

The repository includes `ionic.config.json` and an `ionic:build` hook so the Ionic CLI recognizes this Vite-based Ionic React project and delegates production builds to Vite. You can also use `npm run build` directly.

The `ionic:serve` hook starts the Vite development server when you run `ionic serve`.

Capacitor is configured to use Vite's `dist` output. Run `npm run build` before `npx cap sync` (or `ionic capacitor sync`). Add the iOS or Android platform package and native project when you're ready to target that platform.
