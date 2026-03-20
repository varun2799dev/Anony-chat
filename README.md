# AnonChat — Anonymous Random Text Chat

A full-stack application that pairs anonymous users for one-to-one real-time text chat. No signup, no persistence of conversation history from the user's perspective.

---

## Architecture Overview

```
┌─────────────────────┐        WebSocket (Socket.IO)        ┌──────────────────────────┐
│   React Frontend    │ ◄──────────────────────────────────► │  Node.js + Socket.IO     │
│   (Vercel)          │                                      │  (Render / Railway)      │
└─────────────────────┘                                      └────────────┬─────────────┘
                                                                          │ SQL (pg)
                                                                          ▼
                                                             ┌──────────────────────────┐
                                                             │     PostgreSQL            │
                                                             │  sessions · messages     │
                                                             └──────────────────────────┘
```

### Components

| Layer | Tech | Purpose |
|---|---|---|
| Frontend | React + Vite | UI, socket client, state |
| Backend | Node.js + Express + Socket.IO | Real-time events, matchmaking |
| Database | PostgreSQL | Session tracking, message logging |
| Realtime | Socket.IO | WebSocket with polling fallback |

---

## Matchmaking & Chat Flow

### State machine

```
idle  ──join_queue──►  searching  ──matched──►  chatting
 ▲                          │                      │
 │                      cancel                  skip ──► searching
 │                          │                      │
 └──────────────────────────┴──────end_chat─────────┘
```

### Socket events

| Event | Direction | Description |
|---|---|---|
| `join_queue` | client → server | User requests a match |
| `waiting` | server → client | Placed in queue, no match yet |
| `matched` | server → client | Partner found, chat begins |
| `send_message` | client → server | User sends a message |
| `message_sent` | server → client | Echo back to sender with ID/timestamp |
| `receive_message` | server → client | Delivered to partner |
| `skip` | client → server | End current chat and re-queue |
| `end_chat` | client → server | End chat, return to idle |
| `partner_disconnected` | server → client | Notify when partner leaves/disconnects |
| `chat_ended` | server → client | Confirm local end_chat |

### Matchmaking algorithm

1. User emits `join_queue`
2. Server checks the in-memory `waitingQueue` (a `Set`)
3. If another user is waiting → create a `roomId`, add both to a Socket.IO room, emit `matched` to both, persist to DB
4. If nobody is waiting → add the user to the queue, emit `waiting`
5. On `skip` → notify partner, tear down room, immediately try to re-match the skipper
6. On `disconnect` → `cleanupSocket()` removes from queue + room, notifies partner

One active chat per socket is enforced: joining the queue while already in a room returns an error.

---

## Database Schema

### `sessions`
| Column | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `socket_id` | TEXT | Socket.IO connection ID |
| `status` | TEXT | `idle` / `waiting` / `chatting` |
| `room_id` | TEXT | Current room (nullable) |
| `partner_id` | TEXT | Partner socket ID (nullable) |
| `created_at` | TIMESTAMPTZ | Row created |
| `updated_at` | TIMESTAMPTZ | Auto-updated via trigger |

### `messages`
| Column | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `room_id` | TEXT | Room the message belongs to |
| `sender_id` | TEXT | Sender socket ID |
| `content` | TEXT | Message body |
| `sent_at` | TIMESTAMPTZ | Send timestamp |

---

## Message Limits

- **Max length**: 500 characters (enforced server-side)
- **Rate limit**: 5 messages per 5 seconds per socket (token bucket)
- Violations return a `message_error` event; the client shows a cooldown banner

---

## Local Development

### Prerequisites
- Node.js ≥ 18
- PostgreSQL running locally

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL, CLIENT_ORIGIN=http://localhost:5173
npm install
npm run migrate     # creates sessions + messages tables
npm run dev         # starts on :3001 with nodemon
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Edit .env: VITE_BACKEND_URL=http://localhost:3001
npm install
npm run dev         # starts on :5173
```

Open two browser windows to `http://localhost:5173` to test matching.

---

## Deployment

### Frontend → Vercel

```bash
cd frontend
# Push to GitHub, import in Vercel
# Set environment variable:
#   VITE_BACKEND_URL = https://your-backend.onrender.com
npm run build       # produces dist/
```

### Backend → Render (recommended, free tier)

1. Create a new **Web Service** on Render, connect your GitHub repo
2. Set **Root Directory** to `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables:
   - `DATABASE_URL` — from your Render PostgreSQL add-on or Supabase
   - `CLIENT_ORIGIN` — your Vercel frontend URL
   - `NODE_ENV=production`
6. Render's free tier spins down after inactivity — consider Railway or Fly.io for better uptime

### Backend → Railway

```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
cd backend
railway init
railway up
railway variables set DATABASE_URL=... CLIENT_ORIGIN=...
```

### Database → Supabase (free)

1. Create project at supabase.com
2. Copy the connection string (`postgresql://...`)
3. Set as `DATABASE_URL` in your backend env
4. Run `npm run migrate` once (or paste the SQL in the Supabase SQL editor)

---

## Known Limitations

1. **Single-server only** — matchmaking uses an in-memory `Set`. Horizontal scaling (multiple server instances) would require a shared store like Redis for the queue and pub/sub for cross-instance socket messaging (e.g. `socket.io-redis` adapter).

2. **No message delivery guarantees** — if a socket disconnects mid-send, the message may be lost. A production system would use acknowledgements and client-side retry.

3. **Render free tier cold starts** — the server spins down after 15 min of inactivity, causing a ~30s delay on the next connection. Use Railway, Fly.io, or a paid tier to avoid this.

4. **No re-join on refresh** — refreshing the page creates a new anonymous session. Any in-progress chat is ended from the perspective of both users.

5. **No message history displayed** — messages shown are only from the current session in memory. The DB stores them for audit purposes but they are not surfaced in the UI.

6. **Rate limiter resets on reconnect** — since limits are per `socket.id`, a user can bypass them by reconnecting. Mitigating this properly requires IP-based or session-cookie-based tracking.
