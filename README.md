# MediNexus Tasks – ATF Team Warmup

MediNexus Tasks is a responsive, multi-user task management web application developed for the ATF AI Challenge Team Warmup.

The application helps users organise their activities, manage tasks, track progress and maintain separate personal task lists. Each user has an individual account, and their task data is protected from access by other users.

## Live Application

**Live URL:** https://atf-todo-warmup-8bhx.vercel.app

**GitHub Repository:** https://github.com/MediNexus2026-AI/atf-todo-warmup

**Hosting Platform:** Vercel

## Features

### 1. Authentication
- User registration and login.
- Secure authentication using Supabase Auth.
- Persistent user sessions.
- Protected application pages.
- User-specific data access.
- Logout functionality.

### 2. Task Management
- Create, edit and delete tasks.
- Mark tasks as completed or reopen them.
- Assign tasks to different lists.
- Set task priorities: Low, Medium and High.
- Categorise tasks.
- Search and filter tasks.
- View all, open and completed tasks.

### 3. List Management
- Create task lists.
- Rename existing lists.
- Delete task lists with appropriate handling.
- Organise tasks into different lists.
- Move tasks when deleting a list.

### 4. Dashboard
- View total tasks.
- Monitor completed and pending tasks.
- Track task progress.
- View recent activities.

### 5. Settings
- Update display name.
- Set default task priority.
- Enable compact task view.
- Choose whether completed tasks are displayed.

### 6. Security and Data Persistence
- Supabase PostgreSQL database.
- Supabase Auth for user authentication.
- Row Level Security (RLS) policies.
- User-specific database records.
- Protection against unauthorised access to other users' data.
- Persistent data across sessions and devices.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Version Control | Git and GitHub |
| Hosting | Vercel |
| Development Environment | PyCharm / VS Code |

## Project Structure

```text
atf-todo-warmup/
├── docs/
│   ├── fatima-ui-ux.md
│   ├── issac-database-design.md
│   ├── mapope-testing-report.md
│   └── mawdood-authentication-security.md
├── public/
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── register/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── utils/
│   │   └── supabase/
│   │       ├── client.ts
│   │       └── server.ts
│   └── proxy.ts
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
└── tsconfig.json
```

*Note: The structure above highlights the main project directories and files.*

## Getting Started

### Prerequisites

Before running the project locally, ensure you have:

- Node.js installed.
- npm installed.
- A Supabase account and project.

### 1. Clone the repository

```bash
git clone https://github.com/MediNexus2026-AI/atf-todo-warmup.git
```

### 2. Navigate into the project

```bash
cd atf-todo-warmup
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the project root directory.

Add the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholders with the corresponding values from your Supabase project settings.

**Security note:** Never commit `.env.local`, passwords, service-role keys or other private credentials to GitHub.

### Database Setup

MediNexus Tasks uses Supabase PostgreSQL for data storage and Supabase Auth for user authentication.

To configure the database in a new Supabase project:

1. Create a Supabase project at https://supabase.com.
2. Open the project's SQL Editor.
3. Open `supabase/supabase-setup.sql` from this repository.
4. Copy its SQL contents into the Supabase SQL Editor.
5. Run the script to create the required tables, relationships, indexes, Row Level Security policies and authentication trigger.
6. Configure the Supabase project URL and publishable key in your local `.env.local` file.

The setup script creates the following tables:

- `profiles`
- `task_lists`
- `tasks`

Row Level Security policies restrict authenticated users to their own records.

**Important:** Run this setup script in a new Supabase project. Do not run it blindly against an existing production database.

### 5. Configure Supabase

Set up the required database tables, relationships and Row Level Security policies in your Supabase project.

Ensure the database policies restrict users to accessing and modifying only their own records.

Use the project's actual database schema and policies when configuring a new Supabase instance.

### 6. Start the development server

```bash
npm run dev
```

Open the following address in your browser:

```text
http://localhost:3000
```

## Production Build

To verify that the application builds successfully, run:

```bash
npm run build
```

## Testing

The application has undergone functional testing covering:

- User registration and login.
- Task creation, editing and deletion.
- Task completion and reopening.
- Task list creation and management.
- Search and filtering.
- Dashboard statistics.
- Session persistence.
- Protected application routes.
- User data isolation between accounts.

User data isolation was tested to confirm that one authenticated user cannot access another user's task lists or tasks.

## Security

Security is an important part of the application.

The project uses:

- Supabase Auth for authentication.
- Supabase PostgreSQL for data storage.
- Row Level Security (RLS) to enforce user-specific data access.
- Environment variables for application configuration.
- HTTPS through the production hosting platform.

Passwords are managed through Supabase Auth rather than stored as plain-text application passwords.

## Deployment

The application is deployed using **Vercel**.

**Production URL:** https://atf-todo-warmup-8bhx.vercel.app

The application is publicly accessible over HTTPS.

The source code is maintained in the MediNexus GitHub organisation.

## Team Contributions

The project was developed collaboratively by the MediNexus team.

Individual contributions covering the following areas are documented in the `docs/` directory:

- UI/UX design.
- Database design.
- Authentication and security.
- Testing and quality assurance.

## Project Information

**Team:** MediNexus

**Challenge:** ATF AI Challenge – Team Warmup

**Project Name:** MediNexus Tasks

**Repository:** https://github.com/MediNexus2026-AI/atf-todo-warmup

**Live Application:** https://atf-todo-warmup-8bhx.vercel.app

## Known Issues

No major known issues have been identified during the current testing of the application. Any issues discovered during further testing will be documented and addressed.