# Taskora – Todo Web Application

A modern, responsive Todo web application with secure authentication and user-specific task management, enhanced with productivity features. Built using Next.js, Node.js, and PostgreSQL for the Practical Development Assessment at GIT Lanka (Pvt) Ltd.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| Backend | Node.js using Next.js Route Handlers |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT with HTTP-only cookies |
| Password Hashing | bcrypt |
| Validation | Zod |
| AI Integration | Google Gemini API |
| Email Service | SMTP |
| External API | YouTube Data API v3 |

## Features

### 1. Authentication & User Management

- User registration and login
- Secure logout functionality
- Forgot password and password reset via email
- Secure password hashing using bcrypt (cost factor 12)
- JWT-based authentication using HTTP-only cookies
- Protected pages and API endpoints
- Server-side input validation using Zod
- Duplicate email detection and password strength validation
- Modern user profile management

### 2. Todo Management

- Create, edit, and delete todos
- Mark tasks as completed or pending
- Search todos by title
- Filter tasks by status (All / Pending / Completed)
- Set task priorities (High / Medium / Low)
- Assign due dates to tasks
- User-specific task management with server-side ownership checks

### 3. Smart Dashboard

- Overview of total, completed, pending, and overdue tasks
- Daily task overview
- Productivity insights
- Task progress tracking

### 4. Notifications

- Daily task notifications
- Due-date reminders
- Notifications to help users stay on track

### 5. Focus Mode

- Pomodoro-style focus timer
- Focus and break sessions
- Task-based focus sessions
- Track time spent on individual tasks
- Focus statistics and productivity insights
- Optional focus music

### 6. AI Assistant

Integrated with the Google Gemini API to provide intelligent productivity assistance.

- **Task Suggestions:** Suggests tasks based on user requirements.
- **Task Prioritization:** Helps users identify important tasks.
- **Task Breakdown:** Breaks complex tasks into smaller, manageable tasks.
- **Daily Planning:** Helps users organize their daily activities.
- **Task Summaries:** Provides summaries and insights based on task information.

AI-generated task changes are presented as suggestions. Users must review and apply the proposed actions before changes are made to their todos.

### 7. Additional Features

- YouTube video search and recommendations using YouTube Data API v3.
- Responsive user interface for different screen sizes.

## Architecture

The backend follows a layered architecture to maintain separation of concerns and improve maintainability.

```text
Route Handler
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
PostgreSQL

DTO (Zod Validation)
     |
     v
Request Validation
```

The frontend follows a feature-based architecture. Feature-specific components, hooks, contexts, and utilities are organized inside `src/features`, while reusable UI components are maintained in `src/components`.

## Project Structure

```text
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

Make sure you have the following installed:

- Node.js 20 or later
- PostgreSQL (local installation or a hosted database such as Neon)
- Git
- npm

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure PostgreSQL

Create a PostgreSQL database.

For a local database, you can create a database named `todo_db` using pgAdmin or the following command:

```bash
createdb -U postgres todo_db
```

Alternatively, create a hosted PostgreSQL database using a provider such as Neon and obtain its connection string.

### 4. Configure Environment Variables

Create a `.env` file in the project root by copying `.env.example`.

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/todo_db"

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

#### Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL database connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | JWT expiration time (e.g. `7d`) |
| `AI_PROVIDER` | AI provider configuration |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model used by the AI Assistant |
| `GEMINI_EMBED_MODEL` | Optional embedding model configuration |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | Email account used for sending emails |
| `SMTP_PASS` | Email app password or SMTP credential |
| `MAIL_FROM` | Sender email address |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key |

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Important Notes:**

- Never commit your `.env` file or expose API keys and credentials.
- Make sure `.env` is included in `.gitignore`.
- URL-encode special characters in database passwords. For example, `@` should be encoded as `%40`.
- Hosted PostgreSQL providers may require SSL parameters in the connection string.

### 5. Run Database Migrations

Apply the Prisma migrations to create the database tables:

```bash
npm run db:migrate
```

### 6. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run db:migrate` | Apply database migrations |
| `npx prisma studio` | Open Prisma Studio to browse database records |

## API Reference

### Authentication

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Authenticate a user |
| POST | `/api/auth/logout` | No | Log out and clear the authentication cookie |
| GET | `/api/auth/me` | Yes | Retrieve the current authenticated user |

### Todo Management

All Todo endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/todos` | Retrieve todos |
| POST | `/api/todos` | Create a todo |
| GET | `/api/todos/:id` | Retrieve a specific todo |
| PATCH | `/api/todos/:id` | Update a todo or its status |
| DELETE | `/api/todos/:id` | Delete a todo |

**Search and filtering:**

```text
GET /api/todos?search=study&status=PENDING
```

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats` | Retrieve dashboard statistics |

### Error Responses

The application uses centralized error handling to return consistent JSON responses.

Example validation error:

```json
{
  "error": "Validation failed",
  "details": {
    "email": ["Invalid email address"]
  }
}
```

| Status Code | Description |
|---|---|
| 400 | Bad request or validation error |
| 401 | Authentication required or invalid credentials |
| 404 | Resource not found |
| 409 | Resource conflict, such as duplicate email |
| 500 | Unexpected server error |

## Testing APIs with Postman

A Postman collection is included in the repository for testing the application's API endpoints.

**Postman Collection:** `postman/todo-api.postman_collection.json`

Steps to test:

1. Open Postman.
2. Import the collection JSON file from the `postman/` directory.
3. Start the application using `npm run dev`.
4. Use the default `baseUrl` variable (`http://localhost:3000`).
5. Run the Register or Login request.
6. Test the protected endpoints using the authentication cookie.
7. Test logout and verify that subsequent protected requests return an unauthorized response.

## Security

- Passwords are hashed using bcrypt and are never stored in plain text.
- JWT authentication tokens are stored in HTTP-only cookies.
- Login failures return a consistent error message for unknown emails and incorrect passwords.
- Protected API endpoints verify user authentication.
- Todo operations enforce server-side user ownership checks.
- Request bodies are validated using Zod.
- Sensitive credentials and API keys are stored in environment variables.
- AI-generated Todo actions must be reviewed and applied by the user.

## Author

**H.M. Yehani Harshika Pamunuwa**

- Portfolio: https://yehani.app
- GitHub: https://github.com/yehaniharshika