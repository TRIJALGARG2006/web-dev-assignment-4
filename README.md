# NodeSync — Authenticated Notes & Real-Time Chat Server

**Student Name:** Trijal Garg  
**Roll Number:** 2501010072  
**Course:** Web Dev 3 - Assignment 4  

NodeSync is a modular Node.js and Express backend that combines JWT-based authentication, role-based access control (RBAC), owner-scoped Notes CRUD APIs backed by MongoDB, an `EventEmitter`-driven activity log bus, and real-time room chat over Socket.IO.

---

## Key Capabilities

- **Account Security & Stateless Auth:** Password hashing via `bcrypt`, JWT issuance on sign-in, and HTTP-only `token` cookie delivery alongside JSON responses.
- **Flexible Auth & RBAC Middleware:** `requireAuth` accepts tokens from either `Authorization: Bearer <token>` headers or `Cookie: token=<token>` headers; `requireRole('admin')` enforces role-based route protection.
- **Scoped Notes CRUD + Search:** Full create, list, fetch-by-id, partial update, and delete endpoints under `/api/notes`, with tag filtering, keyword search, pinning, and `ObjectId` validation.
- **Real-Time Room Chat (`Socket.IO`):** Supports joining/leaving named rooms, live room broadcasts, typing indicators, room join/leave notices, and optional JWT handshake parsing.
- **Event-Driven Audit Bus:** Custom `ActivityBus` (`EventEmitter` subclass) emits structured, timestamped server logs for authentication, note mutations, and chat activity.
- **Centralized Error Handling:** Dedicated middleware cleanly formats Mongoose validation errors, duplicate-email conflicts (`409`), malformed JSON (`400`), and missing routes (`404`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js (CommonJS) |
| Web Framework | Express 5 |
| Database / ODM | MongoDB & Mongoose |
| Auth & Hashing | `jsonwebtoken`, `bcrypt` |
| Real-Time Messaging | `socket.io` |
| Configuration | `dotenv` |

---

## Project Structure

```text
web-dev-assignment-4/
├── index.js                         # Server bootstrap, DB connection & graceful shutdown
├── package.json                     # Metadata, scripts, and dependencies
├── .env.example                     # Sample environment variable template
├── .gitignore
├── README.md
└── src/
    ├── app.js                       # Express app factory, /health, route mounting
    ├── config/
    │   ├── db.js                    # MongoDB connect/disconnect helpers
    │   └── env.js                   # Environment loader & startup validation
    ├── controllers/
    │   ├── authController.js        # Signup, login, logout, profile, admin handlers
    │   └── noteController.js        # Scoped CRUD, search, tag & pin handlers
    ├── events/
    │   └── activityBus.js           # Custom EventEmitter audit logger
    ├── middleware/
    │   ├── authenticate.js          # JWT extractor, requireAuth, requireRole, ObjectId check
    │   └── errorHandler.js          # 404 & centralized error formatter
    ├── models/
    │   ├── User.js                  # User schema (password excluded by default)
    │   └── Note.js                  # Note schema with tags, pinning, and owner index
    ├── routes/
    │   ├── auth.js                  # /api/auth routes
    │   └── notes.js                 # /api/notes routes
    └── sockets/
        └── chatSocket.js            # Socket.IO room events & notices
```

---

## Setup & Running Locally

### Prerequisites
- Node.js (v18+ recommended)
- Running MongoDB instance (local `mongod` or MongoDB Atlas URI)

### Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`:**
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/nodesync_db
   JWT_SECRET=replace_with_a_strong_secret_key
   JWT_EXPIRES_IN=2h
   BCRYPT_ROUNDS=10
   CORS_ORIGIN=*
   ```

3. **Start the server:**
   ```bash
   npm start
   ```
   For development auto-reload (Node 18.11+):
   ```bash
   npm run dev
   ```

   Expected startup output:
   ```text
   [database] Connected to MongoDB (127.0.0.1/nodesync_db)
   [server] NodeSync running at http://localhost:5000
   ```

---

## REST API Reference

### Health Check

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns service status, author metadata, and uptime |

---

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Register a new user (`user` or `admin`) |
| `POST` | `/api/auth/login` | Public | Verify credentials, return JWT & set HTTP-only `token` cookie |
| `POST` | `/api/auth/logout` | Authenticated | Clear `token` cookie and log sign-out event |
| `GET` | `/api/auth/me` | Authenticated | Return the currently authenticated user profile |
| `GET` | `/api/auth/admin` | Admin (`RBAC`) | Admin-only verification endpoint |

#### Example: Signup (`POST /api/auth/signup`)
Request:
```json
{
  "username": "ANU123",
  "email": "lollllll212344@example.com",
  "password": "anupass123"
}
```
Response (`201 Created`):
```json
{
  "message": "Account registered successfully",
  "user": {
    "id": "674b1a92f4c12d0012a9c101",
    "username": "ANU123",
    "email": "lollllll212344@example.com",
    "role": "user"
  }
}
```

#### Example: Login (`POST /api/auth/login`)
Request:
```json
{
  "email": "lol23455@gmail.com",
  "password": "hardik789"
}
```
Response (`200 OK`):
```json
{
  "message": "Signed in successfully",
  "token": "<jwt-token>",
  "user": {
    "id": "674b1a92f4c12d0012a9c101",
    "username": "Hardik",
    "email": "lol23455@gmail.com",
    "role": "user"
  }
}
```

---

### Notes API (`/api/notes`)

All endpoints under `/api/notes` require a valid JWT via `Authorization: Bearer <token>` or `token` cookie. Missing or invalid tokens return `401 Unauthorized`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/notes` | Authenticated | Create a note (`title`, `content`, optional `tag`, `pinned`) |
| `GET` | `/api/notes` | Authenticated | List user's notes; supports `?tag=`, `?search=`, `?pinned=true`, and `?scope=all` (admin) |
| `GET` | `/api/notes/:id` | Owner / Admin | Fetch a single note by ID |
| `PUT` | `/api/notes/:id` | Owner | Partially or fully update a note owned by the user |
| `DELETE` | `/api/notes/:id` | Owner / Admin | Delete a note (admins may remove any note) |

#### Example: Create Note (`POST /api/notes`)
Request:
```json
{
  "title": "Assignment 4 Todo List",
  "content": "Finish testing JWT cookies, RBAC admin route, and socket chat before midnight.",
  "tag": "college",
  "pinned": true
}
```
Response (`201 Created`):
```json
{
  "note": {
    "_id": "674b1b4ef4c12d0012a9c109",
    "title": "Assignment 4 Todo List",
    "content": "Finish testing JWT cookies, RBAC admin route, and socket chat before midnight.",
    "tag": "college",
    "pinned": true,
    "owner": "674b1a92f4c12d0012a9c101",
    "createdAt": "2026-12-01T01:45:00.000Z",
    "updatedAt": "2026-12-01T01:45:00.000Z"
  }
}
```

---

## Real-Time Chat (`Socket.IO`)

Connect any Socket.IO client (such as Postman's Socket.IO client) to `http://localhost:5000`.

### Events

| Event | Direction | Payload |
| --- | --- | --- |
| `joinRoom` | Client -> Server | `"chill-zone"` or `{ "room": "chill-zone", "username": "Rohan_XD" }` |
| `leaveRoom` | Client -> Server | `"chill-zone"` or `{ "room": "chill-zone" }` |
| `chatMessage` | Client <-> Server | `{ "room": "chill-zone", "username": "Hardik", "message": "yo backend is up!" }` |
| `typing` | Client <-> Server | `{ "room": "chill-zone", "username": "ANU123", "isTyping": true }` |
| `roomNotice` | Server -> Client | `{ "room": "chill-zone", "message": "Rohan_XD joined the room", "timestamp": "..." }` |

### Testing Chat in Postman
1. Open a new **Socket.IO** tab and connect to `http://localhost:5000`.
2. In the **Events** tab, add `chatMessage` and `roomNotice` with **Listen** enabled.
3. Emit `joinRoom` with text `chill-zone` (or JSON `{"room": "chill-zone", "username": "Rohan_XD"}`).
4. Emit `chatMessage` with JSON:
   ```json
   {
     "room": "chill-zone",
     "username": "Hardik",
     "message": "Server and Socket.IO rooms are working!"
   }
   ```

---

## Event-Driven Logging (`ActivityBus`)

`src/events/activityBus.js` logs lifecycle events to the server console with ISO timestamps:
- `auth:signup` — New account created
- `auth:login` — Successful user sign-in
- `auth:logout` — User sign-out
- `note:created` / `note:updated` / `note:deleted` — Note mutations
- `chat:joined` / `chat:message` — Socket room joins and messages
