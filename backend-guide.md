# Backend Architecture Guide: Book Lover Website

This document outlines the backend architecture for a book review + reading tracker site aimed at the general public. Stack: **Node.js/Express, MongoDB, deployed as serverless functions on Vercel** — fully buildable on free tiers.

---

## 1. Tech Stack

| Layer | Choice | Why | Free Tier |
|---|---|---|---|
| Language/Framework | Node.js + Express (as Vercel serverless functions) | Lightweight, huge ecosystem | Vercel Hobby: 100GB bandwidth, 100K invocations/month, forever free (personal use only) |
| Database | MongoDB Atlas | Flexible schema, easy relationships, JSON-shaped | M0 cluster: 512 MB storage, forever free |
| ODM | Mongoose | Schema validation + middleware hooks for MongoDB | — |
| Auth | JWT (jsonwebtoken + bcrypt) | Stateless — no session store needed, ideal for serverless | Free (self-hosted logic) |
| Image storage | Cloudinary | Built for image uploads/transformations (better fit than raw S3) | 25 credits/month forever free (1 credit = 1GB storage/bandwidth or 1K transformations) |
| Hosting | Vercel (Hobby plan) | Zero-config deploys, generous free serverless limits | Free forever, non-commercial use |
| External data | Google Books API | Auto-fill book details (title, author, cover) | Free, generous rate limits |
| Caching | *Not used yet* | Not needed at MVP scale — see Section 8 if ever needed | Upstash Redis (Vercel-friendly) when the time comes |
| Real-time (Socket.io) | *Not used* | App is CRUD-based, no live/bidirectional features needed; also incompatible with Vercel's serverless model without extra infra | N/A |

---

## 2. High-Level Architecture

```
┌─────────────┐      HTTPS/REST       ┌──────────────────────┐
│   Frontend   │  ───────────────────▶ │  Vercel Serverless    │
│  (React/etc) │  ◀─────────────────── │  Functions (Express)  │
└─────────────┘                        └──────────┬────────────┘
                                                   │
                     ┌─────────────────────────────┼─────────────────────────┐
                     ▼                             ▼                         ▼
            ┌─────────────────┐         ┌──────────────────┐      ┌───────────────────┐
            │  MongoDB Atlas   │         │    Cloudinary     │      │  Google Books API  │
            │  (M0 free tier)  │         │  (image storage)   │      │  (external data)   │
            └─────────────────┘         └──────────────────┘      └───────────────────┘
```

**Request flow:**
1. Frontend sends a REST request (e.g., `POST /api/reviews`) to a Vercel serverless function.
2. The function verifies the JWT from the request header.
3. It connects to MongoDB Atlas, reusing a cached connection across warm invocations.
4. It performs the DB operation, optionally calling Cloudinary or the Google Books API.
5. Returns a JSON response to the frontend.

---

## 3. Database Schema (MongoDB Collections)

### `users`
```js
{
  _id: ObjectId,
  username: String,
  email: String,
  passwordHash: String,
  bio: String,
  avatarUrl: String,   // Cloudinary URL
  createdAt: Date
}
```

### `books`
```js
{
  _id: ObjectId,
  title: String,
  author: String,
  coverUrl: String,    // Cloudinary URL (or cached from Google Books)
  genre: [String],
  description: String,
  publishedYear: Number,
  externalId: String   // Google Books/Open Library ID, avoids duplicates
}
```

### `reviews`
```js
{
  _id: ObjectId,
  userId: ObjectId,    // ref: users
  bookId: ObjectId,    // ref: books
  rating: Number,       // 1–5
  reviewText: String,
  containsSpoilers: Boolean,
  createdAt: Date
}
```

### `shelves` (tracking status)
```js
{
  _id: ObjectId,
  userId: ObjectId,
  bookId: ObjectId,
  status: String,       // 'want_to_read' | 'currently_reading' | 'read' | 'dnf'
  progressPercent: Number,
  startedAt: Date,
  finishedAt: Date
}
```

### `comments`
```js
{
  _id: ObjectId,
  reviewId: ObjectId,
  userId: ObjectId,
  text: String,
  createdAt: Date
}
```

### `readingChallenges`
```js
{
  _id: ObjectId,
  userId: ObjectId,
  year: Number,
  goalCount: Number,
  booksCompleted: Number
}
```

**Indexing tip**: add indexes on `bookId`, `userId`, and `externalId` (unique) to keep queries and duplicate-checks fast as data grows.

---

## 4. Project Structure (Vercel Serverless Layout)

Each file under `/api` automatically becomes its own serverless function/endpoint — no `app.listen()` needed.

```
/api
  /auth
    signup.js
    login.js
    logout.js
  /books
    index.js         → GET (list/search), POST (create)
    [id].js           → GET single book
  /reviews
    index.js         → GET, POST
    [id].js           → PUT, DELETE
  /shelves
    index.js
    [id].js
  /users
    [id]/stats.js
    [id]/shelves.js
  /comments
    [reviewId].js

/lib
  db.js               → MongoDB connection (cached/reused across invocations)
  cloudinary.js        → Cloudinary config
  auth-middleware.js   → JWT verification helper
  googleBooks.js       → external API wrapper

/models
  User.js
  Book.js
  Review.js
  Shelf.js
  Comment.js
```

---

## 5. API Endpoints (REST-style)

### Auth
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`

### Books
- `GET /api/books` – list/search books (query params: genre, author, search term)
- `GET /api/books/:id` – single book detail
- `POST /api/books` – add a new book (auto-imported from external API)

### Reviews
- `GET /api/reviews` – all reviews (filter by book, user, rating)
- `POST /api/reviews` – create review (auth required)
- `PUT /api/reviews/:id` – edit own review
- `DELETE /api/reviews/:id`

### Shelves (tracking)
- `GET /api/users/:id/shelves` – get a user's shelves
- `POST /api/shelves` – add book to a shelf
- `PUT /api/shelves/:id` – update status/progress

### Stats
- `GET /api/users/:id/stats` – aggregate data: books read this year, avg rating, genre breakdown

### Comments
- `POST /api/reviews/:id/comments`
- `DELETE /api/comments/:id`

---

## 6. Key Backend Logic

1. **Auto-fill book data**: When a user searches for a book, call the Google Books API server-side, then save the result into `books` (checked against `externalId`) to avoid duplicate lookups.
2. **Progress tracking**: Store `progressPercent` on the shelf document; update via a PATCH-style request when reading status changes.
3. **Stats aggregation**: Use MongoDB's aggregation pipeline (`$match`, `$group`, `$sum`) to compute books read per month/year, average rating, and genre distribution.
4. **Auth (stateless)**: JWT issued on login, verified per-request via middleware — no session store needed, which fits Vercel's serverless model well.
5. **DB connection reuse**: Cache the MongoDB connection in `/lib/db.js` so warm serverless invocations don't reconnect on every request.
6. **Permissions**: Users can only edit/delete their own reviews and comments — enforced at the API layer (`req.user.id === review.userId`), not just the UI.
7. **Validation & rate limiting**: Validate input with Joi or Zod; add basic rate limiting on write endpoints to prevent spam.

---

## 7. Why This Fits Serverless Well
- No persistent connections needed — no Socket.io, no long-running processes
- JWT auth avoids needing a session store
- Every route is an independent function that scales automatically
- MongoDB Atlas and Cloudinary are both accessed over HTTPS, so they work fine from short-lived functions

---

## 8. Not Used (and Why)

| Tool | Why Skipped |
|---|---|
| **Redis** | Not needed at MVP scale. Consider later only for caching external API calls, rate limiting at scale, or leaderboards — Upstash Redis integrates well with Vercel if that day comes. |
| **Socket.io** | The app is CRUD-based (reviews, shelves, stats) with no real-time/bidirectional features. Socket.io also requires a persistent connection, which doesn't fit Vercel's serverless functions without extra always-on infrastructure. |
| **AWS S3** | Free tier is time-limited (12 months) and capped at 5GB/2,000 PUTs per month. Cloudinary is purpose-built for image handling and has a permanent free tier. |

---

## 9. Suggested Build Order

1. Set up MongoDB Atlas cluster + Mongoose schemas
2. Set up Vercel project structure (`/api` folder) + `.env` config
3. Build auth endpoints (signup/login with bcrypt + JWT, logout)
4. Build book endpoints + Google Books API integration
5. Build reviews CRUD
6. Build shelves/tracking endpoints
7. Build stats aggregation endpoint
8. Build comments
9. Add input validation and rate limiting last

---

## 10. Optional Enhancements (Later Phase)
- Reading challenge notifications (email reminders)
- Public API so other developers can pull review data
- Recommendation engine based on genre/rating history
- Full-text search (MongoDB Atlas Search or Meilisearch/Algolia)
- Redis caching once traffic/API-call volume justifies it

---

*Next step: once this backend is scaffolded, connect it to the frontend pages outlined earlier (Home, Reviews, My Shelves, Stats, Book Detail).*
