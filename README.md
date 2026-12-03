# Todo Web Application

A responsive Todo web application with secure authentication and user-specific todo management, built for the Practical Development Assessment.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (React, App Router), TypeScript, Tailwind CSS |
| Backend | Node.js via Next.js Route Handlers (`src/app/api`) |
| Database | PostgreSQL (local or hosted, e.g. Neon) with Prisma ORM |
| Authentication | JWT in an httpOnly cookie, bcrypt password hashing |
| Validation | Zod |

## Features

### Authentication
- User registration and login
- Logout
- Secure password hashing (bcrypt, cost factor 12)
- JWT stored in an httpOnly cookie, with session expiry (7 days)
- Protected pages and protected APIs (Next.js middleware plus per-request checks)
- Input validation: email format, password strength, duplicate email
- Clear, consistent JSON error responses

### Todo Management
- Create, edit and delete todos
- Mark todos as completed or pending
- Search todos by title
- Filter todos (All / Pending / Completed)
- A user can only see and modify their own todos (ownership enforced on the server)

### Extras
- Dashboard analytics: total, completed, pending and overdue tasks
- Todo priority and due date

## Architecture

The backend follows a layered architecture:

```
Route Handler -> Controller -> Service -> Repository -> Prisma -> PostgreSQL
                     |
                   DTO (Zod validation)
```

| Layer | Responsibility |
|---|---|
| Route Handler (`src/app/api`) | Thin HTTP entry point, delegates to a controller |
| Controller | Reads the request, validates it with a DTO, builds the HTTP response |
| Service | Business logic (hashing, credential checks, ownership rules) |
| Repository | Database access only (Prisma queries) |
| DTO | Zod schemas describing valid request bodies and query strings |
| Middleware | `src/middleware.ts` protects pages and APIs; `server/middleware` holds request helpers |

The frontend is organised by feature (`src/features`) with shared UI in `src/components`.

## Project Structure

```
.
├── README.md
├── postman/                     # Postman collection for API testing
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── middleware.ts            # route protection (JWT check)
│   ├── app/
│   │   ├── (auth)/              # login, register pages
│   │   ├── (app)/               # dashboard, todos pages
│   │   └── api/                 # route handlers
│   ├── server/                  # backend layers
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── dto/
│   │   ├── middleware/
│   │   └── utils/
│   ├── features/                # auth, todos, dashboard
│   ├── components/              # ui, layout
│   └── lib/
├── .env.example
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites
- Node.js 20 or later
- A PostgreSQL database (local installation, or a hosted one such as Neon)
- Git

### 1. Clone and install
```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

### 2. Create a database
Create an empty PostgreSQL database.

- **Local:** create a database named `todo_db` with pgAdmin or `createdb -U postgres todo_db`.
- **Hosted (e.g. Neon):** create a project and copy its connection string.

### 3. Configure environment variables
Copy `.env.example` to `.env` and fill in the values.

```bash
# macOS / Linux
cp .env.example .env
# Windows (PowerShell)
copy .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |

Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Notes:
- Special characters in the database password must be URL-encoded (for example `@` becomes `%40`).
- Hosted databases usually need `?sslmode=require` at the end of the connection string.

### 4. Create the tables
```bash
npm run db:migrate
```

### 5. Start the app
```bash
npm run dev
```
Open http://localhost:3000.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run db:migrate` | Apply the database migrations |
| `npx prisma studio` | Browse the database in the browser |

## API Reference

All request and response bodies are JSON. Authentication uses an httpOnly cookie named `token`, set by the register and login endpoints.

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create an account and sign in |
| POST | `/api/auth/login` | No | Sign in |
| POST | `/api/auth/logout` | No | Clear the auth cookie |
| GET | `/api/auth/me` | Yes | Get the current user |

Register body:
```json
{ "name": "Test User", "email": "test@example.com", "password": "Test1234" }
```
Password rules: at least 8 characters, with at least one letter and one number.

### Todos (authentication required)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/todos?search=&status=` | List todos (search by title, filter by status) |
| POST | `/api/todos` | Create a todo |
| GET | `/api/todos/:id` | Get a single todo |
| PATCH | `/api/todos/:id` | Edit a todo or change its status |
| DELETE | `/api/todos/:id` | Delete a todo |

### Dashboard (authentication required)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats` | Total, completed, pending and overdue counts |

### Error format
```json
{
  "error": "Validation failed",
  "details": { "email": ["Invalid email address"] }
}
```

| Status | Meaning |
|---|---|
| 400 | Validation error or malformed JSON |
| 401 | Not authenticated, or invalid credentials |
| 404 | Resource not found (also returned for another user's todo) |
| 409 | Email already registered |
| 500 | Unexpected server error |

## Testing the API with Postman

1. Import `postman/todo-api.postman_collection.json` into Postman.
2. Start the app with `npm run dev`. The collection uses the variable `baseUrl` (default `http://localhost:3000`).
3. Run **Register** or **Login**. Postman stores the `token` cookie automatically and sends it with later requests to the same host.
4. Run the protected requests (for example **Me**). After **Logout**, the same request returns `401`.

## Security Notes
- Passwords are hashed with bcrypt and never stored or returned in plain text.
- The JWT is stored in an httpOnly cookie, so client-side JavaScript cannot read it.
- Login failures return the same message for an unknown email and a wrong password.
- Every todo query is scoped to the authenticated user's id, so one user cannot read or change another user's data.
- All request bodies are validated on the server with Zod.
- Secrets live in `.env`, which is excluded from version control.

## Author
H.M. Yehani Harshika Pamunuwa