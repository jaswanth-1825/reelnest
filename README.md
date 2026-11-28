# Reelnest - Netflix Clone (Open Innovation project)

A streaming app with a **Supabase (PostgreSQL) database**, an **Express backend API** and a **vanilla JS frontend**.

## Features
- Browse movies by row (Top rated, New releases, per genre), hero banner, search and genre filter
- Sign up / sign in with Supabase Auth
- Personal "My List" saved per user (protected API + Row Level Security)
- Built-in video player, responsive layout, keyboard accessible

## Architecture
```
Browser (frontend/)  -->  Express API (backend/server.js)  -->  Supabase (PostgreSQL + Auth)
```
| Table       | Purpose                                   |
|-------------|-------------------------------------------|
| `movies`    | Catalogue (public read)                   |
| `watchlist` | user_id + movie_id (each user sees own)   |
| `auth.users`| Managed by Supabase Auth                  |

## Setup (about 5 minutes)
1. **Supabase**: create a project at supabase.com. Open *SQL Editor*, paste `database/schema.sql`, click *Run*.
   You can now show the tables and rows in *Table Editor* (this is your database demo).
2. **Auth**: Supabase -> Authentication -> Providers -> Email. For easy demos turn off "Confirm email".
3. **Backend**:
   ```bash
   cd backend
   cp .env.example .env      # paste SUPABASE_URL and SUPABASE_ANON_KEY (Project Settings -> API)
   npm install
   npm start
   ```
4. Open **http://localhost:3000** (the backend also serves the frontend).

## API
| Method | Route                  | Auth | Description          |
|--------|------------------------|------|----------------------|
| GET    | /api/movies?genre=&q=  | No   | List / filter / search |
| GET    | /api/movies/:id        | No   | One title            |
| GET    | /api/watchlist         | Yes  | My List              |
| POST   | /api/watchlist         | Yes  | `{ "movie_id": 1 }`  |
| DELETE | /api/watchlist/:id     | Yes  | Remove from My List  |

## Demo flow for review
Show Supabase tables -> run backend -> browse and search -> sign up -> add to My List -> refresh the Supabase `watchlist` table to see the new row.

## Future scope
Ratings and reviews, continue watching, admin upload panel, recommendations.
