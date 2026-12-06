# Taskora -- Todo Web Application

Taskora is a modern, responsive Todo web application that helps users
manage tasks and improve productivity through AI assistance, focus
sessions, productivity statistics, and focus music.

Built with Next.js, TypeScript, and PostgreSQL for the Practical
Development Assessment at **GIT Lanka (Pvt) Ltd**.

## Table of Contents

-   [Features](#features)
-   [Tech Stack](#tech-stack)
-   [Architecture](#architecture)
-   [Project Structure](#project-structure)
-   [Getting Started](#getting-started)
-   [Environment Variables](#environment-variables)
-   [Database Setup with Neon](#database-setup-with-neon)
-   [Run the Application](#run-the-application)
-   [API Documentation](#api-documentation)
-   [Live Demo](#live-demo)
-   [Security](#security)
-   [Author](#author)

## Features

### 1. Authentication and User Management

-   User registration and login.
-   Logout functionality.
-   Forgot password and password reset via email.
-   Secure password hashing using bcrypt (cost factor 12).
-   JWT-based authentication using Bearer tokens.
-   Protected pages and API endpoints.
-   Server-side JWT verification.
-   Input validation using Zod.
-   Duplicate email detection and password strength validation.
-   User profile management.

### 2. Todo Management

-   Create, edit, and delete todos.
-   Mark tasks as completed or pending.
-   Search by title, filter by status and priority, sort
-   Priority (High / Medium / Low), due date and optional due time
-   Every user can only see and change their own todos

### 3. Smart Dashboard

-   Overview of total, completed, pending, and overdue tasks.
-   Daily task overview.
-   Productivity insights.
-   Task progress tracking.

### 4. Notifications

-   Daily task notifications.
-   Due-date reminders.
-   Notifications to help users stay on track.

### 5. Focus Mode

-   Pomodoro-style focus timer.
-   Focus and break sessions.
-   Task-based focus sessions.
-   Track time spent on individual tasks.
-   Focus session history and statistics.
-   Productivity insights based on focus sessions.
-   Search for songs and play focus music while working.

### 6. AI Assistant

Integrated with the **Google Gemini API** to provide intelligent
productivity assistance.

-   **Task Suggestions:** Suggests tasks based on user requirements.
-   **Task Prioritization:** Helps users identify important tasks.
-   **Task Breakdown:** Breaks complex tasks into smaller, manageable
    tasks.
-   **Daily Planning:** Helps users organize their daily activities.
-   **Task Summaries:** Provides summaries and insights based on task
    information.

AI-generated task changes are presented as suggestions. Users must
review and apply the proposed actions before changes are made to their
todos.

### 7. Responsive User Interface

-   Responsive layout for desktop, tablet, and mobile screen sizes.
-   User-friendly task management and productivity dashboard.

## Tech Stack

  Layer              Technology
  ------------------ ---------------------------------------------
  Frontend           Next.js 14, React, TypeScript, Tailwind CSS
  Backend            Node.js using Next.js Route Handlers
  Database           PostgreSQL (hosted on Neon)
  ORM                Prisma
  Authentication     JWT Bearer Token Authentication
  Password Hashing   bcrypt
  Validation         Zod
  AI Integration     Google Gemini API
  Email Service      SMTP
  Music Search       YouTube Data API v3

## Architecture

The backend follows a layered architecture to maintain separation of
concerns and improve maintainability.

``` text
Client Request
     |
     v
Next.js Route Handler
     |
     v
Controller
     |
     v
Service
     |
     v
Repository
     |
     v
Prisma ORM
     |
     v
Neon PostgreSQL

DTO (Zod Validation)
     |
     v
Request Validation
```

The frontend follows a feature-based architecture. Feature-specific
components, hooks, contexts, and utilities are organized inside
`src/features`, while reusable UI components are maintained in
`src/components`.

## Project Structure

``` text
.
├── README.md
├── postman/
│   └── todo-api.postman_collection.json
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── middleware.ts
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   └── api/
│   ├── features/
│   │   ├── auth/
│   │   ├── todos/
│   │   ├── focus-sessions/
│   │   ├── notifications/
│   │   ├── profile/
│   │   └── assistant/
│   ├── server/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── dto/
│   │   ├── middleware/
│   │   └── utils/
│   ├── components/
│   └── lib/
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites

Make sure the following are installed:

-   Node.js 20 or later
-   npm
-   Git

A Neon PostgreSQL database is used, so a local PostgreSQL installation
is not required.

### 1. Clone the Repository

``` bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Install Dependencies

``` bash
npm install
```

## Environment Variables

Create a `.env` file in the project root and add the required
environment variables.

``` env
# Database
DATABASE_URL="your_neon_postgresql_connection_string"

# Authentication
JWT_SECRET="your_long_random_secret"
JWT_EXPIRES_IN="7d"

# AI Assistant
AI_PROVIDER="gemini"
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="gemini-2.5-flash"

# Optional: Gemini Embedding Model
GEMINI_EMBED_MODEL=""

# Email Configuration (Password Reset)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_USER="your_email@gmail.com"
SMTP_PASS="your_email_app_password"
MAIL_FROM="your_email@gmail.com"

# YouTube Data API
YOUTUBE_API_KEY="your_youtube_api_key"
```

Replace the placeholder values with your own credentials. Keep `.env`
private and never commit it to the repository.

Generate a secure JWT secret using:

``` bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Database Setup with Neon

Taskora uses **Neon**, a hosted serverless PostgreSQL database.

1.  Visit the [Neon Console](https://console.neon.tech/).
2.  Sign in or create a Neon account.
3.  Create a new project (for example, `Taskora`).
4.  Select PostgreSQL and choose a region.
5.  After the project is created, open the **Connect** option.
6.  Select the required database, branch, and role.
7.  Copy the PostgreSQL connection string.
8.  Add the connection string to the `DATABASE_URL` variable in your
    `.env` file.

Keep the connection string secure because it contains database
credentials.

### Run Database Migrations

After configuring `DATABASE_URL`, apply the Prisma migrations:

``` bash
npm run db:migrate
```

This creates the required database tables in your Neon PostgreSQL
database.

## Run the Application

Start the development server:

``` bash
npm run dev
```

Open <http://localhost:3000> in your browser.

## API Documentation

The project API endpoints can be explored and tested using the published
API documentation.

**API Documentation:** [Taskora API
Documentation](https://yeha.docs.buildwithfern.com/todo-assesment/health)

Protected endpoints require a valid JWT Bearer token.

## Live Demo

**Live Application:** `YOUR_DEPLOYED_APP_URL`

### Error Responses

The application uses centralized error handling to return consistent
JSON responses.

Example validation error:

``` json
{
  "error": "Validation failed",
  "details": {
    "email": ["Invalid email address"]
  }
}
```

  Status Code   Description
  ------------- ------------------------------------------------
  400           Bad request or validation error
  401           Authentication required or invalid credentials
  404           Resource not found
  409           Resource conflict, such as duplicate email
  500           Unexpected server error

## Security

-   Passwords are hashed using bcrypt and are never stored in plain
    text.
-   JWT-based authentication is used to secure protected API endpoints.
-   JWT tokens are sent through the `Authorization: Bearer <token>`
    request header.
-   JWT signatures and expiration are verified on the server.
-   Login failures return a consistent error message for unknown emails
    and incorrect passwords.
-   Protected API endpoints verify user authentication.
-   Todo operations enforce server-side user ownership checks.
-   Request bodies are validated using Zod.
-   Sensitive credentials and API keys are stored in environment
    variables.
-   AI-generated Todo actions must be reviewed and applied by the user.

## License

This project is licensed under the **MIT License**. See the [LICENSE]License.txt file for details.

## Author

**H.M. Yehani Harshika Pamunuwa**
