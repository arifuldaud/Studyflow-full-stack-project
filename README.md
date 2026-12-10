
# StudyFlow

StudyFlow is a Next.js App Router application using React, TypeScript, Tailwind CSS, Neon PostgreSQL, and Drizzle ORM.

## Local setup

1. Install dependencies with `npm install`.
2. Create a Neon project and copy its pooled PostgreSQL connection URL.
3. Copy `.env.example` to `.env.local`, set `DATABASE_URL`, and replace `AUTH_SECRET` with a random secret of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
4. Generate and apply the database migration with `npm run db:generate` followed by `npm run db:migrate`.
5. Start the application with `npm run dev` and open `http://localhost:3000`.

## What's included

- Existing public pages moved to the Next.js App Router and TypeScript.
- Neon database client and Drizzle schema for users, study plans, study sessions, and progress.
- Email/password registration and login API routes. Passwords are hashed with bcrypt and sessions use a signed, HTTP-only cookie.
- Firebase Google sign-in verified by the server before creating a StudyFlow session and Neon user record.
- Logout endpoint at `POST /api/auth/logout`.

To enable Google sign-in, enable Google under Firebase Authentication → Sign-in method, add `localhost` to Firebase Authentication → Settings → Authorized domains, and set the Firebase values in `.env.local`. The Firebase project ID is also used by the server to verify sign-in tokens. Restart the dev server after changing environment values.

Password reset/email verification and AI planning integrations need their respective provider credentials. Add authenticated study-plan and progress screens before exposing user-specific database operations.
