# MediNexus Tasks — Authentication and Security Architecture

**Prepared by:** Team Lead / Lead Developer  
**Area:** Authentication, session handling and access control  
**Project:** MediNexus Tasks

## 1. Purpose

This document records the authentication and security architecture implemented in MediNexus Tasks. It describes the current design and identifies checks that should be completed before public deployment.

## 2. Technology

- Next.js 16.5.1
- TypeScript
- Supabase Auth
- `@supabase/ssr`
- Supabase PostgreSQL with Row Level Security

The browser client uses the Supabase publishable key. The server-side client uses the same public project configuration and manages authentication cookies. A secret or service-role key must never be exposed in browser code or committed to the repository.

## 3. Authentication flow

### Registration
The registration page collects a display name, email and password. It calls Supabase Auth sign-up and stores the display name in user metadata. Password validation checks for a minimum length of eight characters and matching confirmation fields. Email confirmation is enabled in the Supabase project.

### Login
The login page uses Supabase password authentication with the supplied email and password. On success, the user is redirected to the dashboard.

### Session persistence
Supabase SSR cookie handling supports session continuity across page requests and refreshes. The Next.js proxy refreshes the authentication session by calling `supabase.auth.getUser()`.

### Logout
The dashboard provides a logout action. After sign-out, the user is returned to the login page.

## 4. Protected routes

The dashboard checks the authenticated user and redirects unauthenticated visitors to `/login`. The login and registration pages also check whether a user is already signed in and redirect authenticated users to the dashboard.

## 5. Database access control

Row Level Security is enabled on:
- `public.profiles`
- `public.task_lists`
- `public.tasks`

Policies use `auth.uid()` to restrict each authenticated user's access to rows associated with their own user ID. Both `USING` and `WITH CHECK` conditions are configured for the relevant ownership column.

The tasks table also has a composite foreign key linking `(list_id, user_id)` to `(id, user_id)` in `task_lists`, helping prevent a task from being associated with another user's list.

## 6. Security configuration and deployment checklist

Before deployment:
- Add the production domain to Supabase Auth's allowed redirect URLs.
- Set the correct production Site URL in Supabase Auth settings.
- Configure the production environment variables in the hosting platform.
- Keep `.env.local` out of Git commits.
- Never commit database passwords, service-role keys or other secrets.
- Confirm RLS policies are enabled and correct.
- Test two separate accounts against the deployed application.
- Perform a dedicated database-level RLS test; the earlier dashboard test alone does not prove every direct database access path is isolated.

## 7. Verification already performed

The following application-level checks passed during development:
- Logged-out access to `/` redirects to `/login`.
- Successful login opens the dashboard.
- Refreshing the dashboard preserves the signed-in session.
- Logout returns the user to `/login`.
- A second test account displayed its own empty dashboard and default list rather than the first account's dashboard data.

A separate database-level RLS isolation test remains to be completed and documented.

## 8. Conclusion

MediNexus Tasks uses Supabase Auth, cookie-based SSR session handling, protected dashboard access and PostgreSQL RLS policies. The application-level authentication checks passed locally. Production redirect configuration and deeper RLS verification remain part of deployment readiness.
