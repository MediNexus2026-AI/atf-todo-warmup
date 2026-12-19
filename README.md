# MediNexus Tasks – ATF Team Warmup

MediNexus Tasks is a responsive, multi-user task management web application developed for the ATF AI Challenge Team Warmup.

The application helps users organise their activities, manage tasks, track progress and maintain separate personal task lists.

## Features

### Authentication
- User registration and login.
- Secure authentication using Supabase Auth.
- Persistent user sessions.
- Protected application pages.
- User-specific data access.

### Task Management
- Create, edit and delete tasks.
- Mark tasks as completed or reopen them.
- Assign tasks to different lists.
- Set task priorities: Low, Medium and High.
- Categorise tasks.
- Search and filter tasks.
- View all, open and completed tasks.

### List Management
- Create, rename and delete task lists.
- Organise tasks into different lists.
- Move tasks when deleting a list.

### Dashboard
- View total, completed and pending tasks.
- Monitor task progress.
- View recent activities.

### Settings
- Update display name.
- Set default task priority.
- Enable compact task view.
- Choose whether completed tasks are displayed.

### Security and Data Persistence
- Supabase PostgreSQL database.
- Row Level Security (RLS) policies.
- User-specific database records.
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
| Development Environment | PyCharm / VS Code |

## Project Structure

```text
medinexus-atf-warmup/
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

## Getting Started

### Prerequisites

- Node.js
- npm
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

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholders with your own Supabase project credentials.

**Important:** Never commit `.env.local` or expose your Supabase credentials.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Build

To verify the application build:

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
- Application-level user data separation.

Further production and database-level security verification remains part of the QA process.

## Deployment

**Hosting platform:** To be finalised.

**Live application URL:** To be added after deployment.

## Team Contributions

The project is developed collaboratively by the MediNexus team.

Individual contributions covering UI/UX design, database design, authentication and security, and quality assurance will be documented in the repository.

## Project

**Team:** MediNexus

**Challenge:** ATF AI Challenge – Team Warmup

**Repository:** https://github.com/MediNexus2026-AI/atf-todo-warmup
