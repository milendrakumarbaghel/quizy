# Quizy

A full-stack quiz experience where users can tackle a timed five-question quiz, submit their answers, and instantly review their results with a detailed breakdown.

## Tech stack

- **Backend:** Node.js, Express, Prisma ORM, PostgreSQL
- **Frontend:** React (Vite), React Router, Context API, Tailwind CSS
- **Tooling:** Jest (backend unit tests), Nodemon, Vite build pipeline

## Features

- Fetch quiz questions (without correct answers) from a PostgreSQL database.
- Record user selections, submit answers, and compute scores on the server.
- Timed quiz experience with automatic submission when time expires.
- Detailed results page highlighting correct vs. incorrect responses.
- Protected routing to guard the quiz flow and results page.
- In-browser admin panel to create and delete quizzes, plus author questions.

## Getting started

### Prerequisites

- Node.js LTS (>= 18)
- PostgreSQL database

### 1. Backend setup

```bash
cd backend
cp .env.example .env
# Update DATABASE_URL to point to your PostgreSQL instance
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

The API will default to `http://localhost:4000`. Key endpoints:

- `GET /api/health`
- `GET /api/quizzes` — list quizzes with question counts.
- `POST /api/quizzes` — create a quiz (`{ "title": "JavaScript Basics" }`).
- `DELETE /api/quizzes/:quizId` — remove a quiz and all of its questions.
- `POST /api/quizzes/:quizId/questions` — add a question. Example payload:

  ```json
  {
    "text": "Select all prime numbers",
    "type": "MULTIPLE_CHOICE",
    "options": [
      { "text": "2", "isCorrect": true },
      { "text": "3", "isCorrect": true },
      { "text": "4" }
    ]
  }
  ```

- `GET /api/quizzes/:quizId/questions` — fetch quiz questions without correct answers.
- `POST /api/quizzes/:quizId/submit` — grade a quiz. Example payload:

  ```json
  {
    "answers": [
      { "questionId": "q1", "optionIds": ["optA"] },
      { "questionId": "q2", "optionIds": ["optB", "optC"] },
      { "questionId": "q3", "textAnswer": "photosynthesis" }
    ]
  }
  ```

  Response:

  ```json
  { "score": 3, "total": 5 }
  ```

### 2. Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies API calls to the backend URL configured via `VITE_API_URL`.
Head to `/manage` to create new quizzes and questions; start quizzes from the homepage once they exist.

## Testing

Run backend unit tests for the scoring logic:

```bash
cd backend
npm test
```

## Environment variables

- **Backend** (`backend/.env`)
  - `DATABASE_URL` — PostgreSQL connection string
  - `PORT` — API listening port (defaults to `4000`)
- **Frontend** (`frontend/.env`)
  - `VITE_API_URL` — Base API URL (defaults to `http://localhost:4000/api`)
  - `VITE_QUIZ_ID` — Quiz identifier (`general-knowledge` seeded by default)
  - `VITE_SECONDS_PER_QUESTION` — Timer length per question

## Project structure

```
backend/
  prisma/
  src/
  tests/
frontend/
  src/
```

## Next steps

- Add authentication to support multiple users and track historical scores.
- Expand the quiz catalogue with CRUD endpoints and an admin UI.
- Enhance accessibility with keyboard-first navigation and screen reader tweaks.
