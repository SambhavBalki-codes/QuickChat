# QuickChat — Real-time MERN Chat Application

A full-stack real-time chat application built with the MERN stack and Socket.io. Supports instant messaging, image sharing, online presence indicators, unseen message counts, and live typing indicators.

🔗 **Live Demo:** [mern-realtime-chat.vercel.app](https://mern-realtime-chat.vercel.app)

📁 **GitHub:** [Namala-Yeshwanth/MERN-Realtime-Chat](https://github.com/Namala-Yeshwanth/MERN-Realtime-Chat)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     React Client (Vite)                          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐ │
│  │  AuthContext │  │  ChatContext │  │       Pages           │ │
│  │  - token     │  │  - messages  │  │  Login / Home /       │ │
│  │  - authUser  │  │  - users     │  │  Profile              │ │
│  │  - socket    │  │  - unseen    │  └───────────────────────┘ │
│  └──────┬───────┘  └──────┬───────┘                            │
└─────────│─────────────────│──────────────────────────────────── ┘
          │ HTTP (axios)     │ HTTP (axios)
          │                  │
┌─────────▼──────────────────▼──────────────────────────────────┐
│                    Express.js Server                            │
│                                                                 │
│  ┌─────────────┐   ┌──────────────┐   ┌────────────────────┐  │
│  │  /api/auth  │   │ /api/messages│   │   protectRoute     │  │
│  │  signup     │   │  getUsers    │   │   middleware        │  │
│  │  login      │   │  getMessages │   │   (JWT verify)     │  │
│  │  update     │   │  sendMessage │   └────────────────────┘  │
│  │  checkAuth  │   │  markSeen    │                            │
│  └─────────────┘   └──────────────┘                            │
└───────────────────────────┬────────────────────────────────────┘
                            │
          ┌─────────────────┼──────────────────┐
          │                 │                  │
┌─────────▼──────┐  ┌───────▼───────┐  ┌──────▼──────────┐
│   MongoDB      │  │  Socket.io    │  │   Cloudinary    │
│   (Mongoose)   │  │               │  │                 │
│                │  │  - newMessage │  │  Profile pics   │
│  Users         │  │  - typing     │  │  Chat images    │
│  Messages      │  │  - onlineUsers│  │                 │
└────────────────┘  └───────────────┘  └─────────────────┘
```

**Real-time flow:**
1. User A sends a message → HTTP POST to Express → saved to MongoDB
2. Server checks if User B has an active socket → emits `newMessage` event
3. User B's client receives the event → updates message list instantly
4. If User B is not in the conversation → unseen message count increments
5. Typing events flow the same way — emit on keypress, stop after 2s inactivity

---

## Tech Stack

| Technology | Why I chose it |
|---|---|
| **React + Vite** | Vite's HMR is significantly faster than Create React App during development. React's component model maps naturally to a chat UI — sidebar, chat window, and right panel are independent components that update independently. |
| **Node.js + Express** | JavaScript on both client and server means shared mental model and no context switching. Express is minimal — for a chat app that mostly proxies between the client, MongoDB, and Socket.io, a lightweight framework is the right call. |
| **MongoDB + Mongoose** | Chat messages are a natural document — sender, receiver, text, image URL, seen status, timestamp. No complex relational joins needed. MongoDB's flexible schema also makes it easy to add new message types (reactions, file attachments) without migrations. |
| **Socket.io** | Abstracts WebSocket complexity — handles reconnection, fallback to long-polling, and room management. The `userSocketMap` pattern for tracking online users is simple and effective for a two-person chat model. |
| **Cloudinary** | Handles image storage, CDN delivery, and automatic optimization. Storing images as base64 in MongoDB would bloat the database — offloading to Cloudinary keeps message documents small and images fast to load. |
| **JWT** | Stateless authentication means no session store needed on the server. Each request carries its own credentials, which works well with the real-time Socket.io connection that also needs to know who the user is. |
| **Tailwind CSS** | Utility-first approach keeps styling co-located with components. No separate CSS files to manage. The dark glassmorphism aesthetic was achievable entirely with Tailwind utilities. |
| **React Hot Toast** | Lightweight, zero-config toast notifications. A chat app has many small async operations (send message, update profile, login) — toasts give instant feedback without building a notification system. |

---

## Key Technical Decisions & Tradeoffs

### 1. Context API over Redux
**Decision:** Used React Context (AuthContext + ChatContext) instead of Redux for global state.

**Tradeoff:** Context is simpler to set up and sufficient for this scale — two main state domains (auth and chat). Redux would add boilerplate without meaningful benefit here. However, if the app grows to include group chats, message threads, or notifications, Context re-renders could become a performance issue and Redux Toolkit or Zustand would be a better choice.

### 2. userSocketMap object over Socket.io rooms
**Decision:** Maintained a simple `{ userId: socketId }` object on the server to track online users instead of using Socket.io rooms.

**Tradeoff:** Simple and fast for direct (one-to-one) messaging — looking up a user's socket ID is O(1). However this approach doesn't scale to multiple server instances — if the app runs on multiple Node.js processes, each has its own `userSocketMap` and can't see other servers' connected users. A Redis adapter would solve this for horizontal scaling.

### 3. Token in custom header over Authorization Bearer
**Decision:** Token is sent via a custom `token` header rather than the standard `Authorization: Bearer` format.

**Tradeoff:** Works functionally but is non-standard. Most security tools, API gateways, and middleware expect `Authorization: Bearer`. This is a known limitation that should be fixed before production use.

### 4. Base64 image upload over multipart form data
**Decision:** Images are converted to base64 on the client and sent as JSON in the request body.

**Tradeoff:** Simpler to implement — no `multer` middleware needed, everything flows through the same JSON endpoint. However base64 encoding increases payload size by ~33%. The server has a 4MB body limit to compensate. For production, direct browser-to-Cloudinary uploads would be more efficient.

### 5. MongoDB over PostgreSQL
**Decision:** Chose MongoDB for message storage over a relational database.

**Tradeoff:** Messages as documents is a natural fit and schema changes are easy. However, complex queries like "find all unseen messages across all conversations grouped by sender" require aggregation pipelines which are less intuitive than SQL. The current `getUsersForSidebar` controller runs N+1 queries (one per user to count unseen messages) — this would need to be replaced with an aggregation pipeline at scale.

---

## How to Run Locally

### Prerequisites
- Node.js 18+
- MongoDB Atlas account or local MongoDB instance
- Cloudinary account

### 1. Clone the repository
```bash
git clone https://github.com/Namala-Yeshwanth/MERN-Realtime-Chat.git
cd MERN-Realtime-Chat
```

### 2. Set up the server
```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
PORT=5000
```

Start the server:
```bash
npm run dev
```

### 3. Set up the client
```bash
cd ../client
npm install
```

Create a `.env` file inside the `client` folder:
```env
VITE_BACKEND_URL=http://localhost:5000
```

Start the client:
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 4. Test the real-time features
Open two different browser windows (or one normal + one incognito), create two accounts, and start chatting to see real-time messaging and online indicators.

---

## How to Run Tests

> Tests are not yet implemented — this is listed as a known limitation and a planned improvement.

When tests are added, they will be run with:

```bash
# Server unit tests
cd server
npm run test

# Client component tests
cd client
npm run test

# End-to-end tests
npm run test:e2e
```

---

## Known Limitations

**Security**

- JWT is stored in `localStorage` — vulnerable to XSS attacks. Should be migrated to `httpOnly` cookies
- Token is sent via a custom `token` header instead of the standard `Authorization: Bearer` format
- JWT tokens have no expiry set — a stolen token is valid forever
- No rate limiting on auth routes — vulnerable to brute force login attacks
- Hashed password is included in the login response `userData` — should be excluded with `.select("-password")`

**Architecture**

- `userSocketMap` is stored in memory — does not work across multiple server instances. Redis adapter required for horizontal scaling
- `getUsersForSidebar` runs N+1 database queries to count unseen messages — needs to be replaced with a MongoDB aggregation pipeline for performance at scale
- No message pagination — entire conversation history loads at once, which becomes slow for long conversations

**Features**

- Typing indicator is partially implemented — socket events are emitted and received on the server but the `isTyping` state in `ChatContainer.jsx` is never updated from the socket, so the UI indicator never shows
- No message deletion or editing
- No group chats
- No push notifications when the app is in the background
- No message search
- Terms of use checkbox on the signup form is not validated — users can submit without checking it

**No automated tests**

There are currently no unit, component, or end-to-end tests.

---

## What I Would Do With More Time

**Immediate fixes**
- Migrate JWT from `localStorage` to `httpOnly` cookies to fix the XSS vulnerability
- Add JWT expiry (`expiresIn: '7d'`) and a refresh token flow
- Fix the typing indicator UI — connect the socket `typing` event to the `isTyping` state in `ChatContainer`
- Replace N+1 unseen messages queries with a single MongoDB aggregation pipeline
- Add message pagination (cursor-based, loading older messages on scroll up)
- Exclude password field from all user query responses

**Feature additions**
- Group chats with admin controls
- Message reactions (emoji reactions on hover)
- Message deletion and editing with edit history
- Read receipts with timestamps
- Push notifications using Web Push API
- Message search across conversations
- File sharing beyond images (PDF, documents)
- Voice messages

**AI integration**
- Smart reply suggestions — 3 clickable AI-generated quick replies based on the last received message
- Message tone detector — warn before sending if a message sounds aggressive or rude
- Conversation summarizer — "Summarize last 50 messages" for long chats
- Auto language detection and inline translation for international users

**Production readiness**
- Add Redis adapter for Socket.io to support horizontal scaling
- Add rate limiting with `express-rate-limit` on auth and message routes
- Migrate to TypeScript on both client and server
- Add Jest unit tests for all controllers and utility functions
- Add Playwright end-to-end tests for login, messaging, and profile update flows
- Set up CI/CD with GitHub Actions

---

## Project Structure

```
├── client/
│   ├── context/
│   │   ├── AuthContext.jsx      # Auth state, socket connection, login/logout
│   │   └── ChatContext.jsx      # Messages, users, real-time subscriptions
│   └── src/
│       ├── components/
│       │   ├── ChatContainer.jsx  # Message list and input
│       │   ├── Sidebar.jsx        # User list with search and unseen counts
│       │   └── RightSidebar.jsx   # Selected user info and shared media
│       ├── pages/
│       │   ├── HomePage.jsx
│       │   ├── LoginPage.jsx
│       │   └── ProfilePage.jsx
│       └── lib/utils.js           # formatMessageTime helper
│
└── server/
    ├── controllers/
    │   ├── messageController.js   # getMessages, sendMessage, markSeen
    │   └── userController.js      # signup, login, updateProfile, checkAuth
    ├── middleware/
    │   └── auth.js                # JWT protectRoute middleware
    ├── models/
    │   ├── Message.js             # senderId, receiverId, text, image, seen
    │   └── User.js                # fullName, email, password, profilePic, bio
    ├── routes/
    │   ├── messageRoutes.js
    │   └── userRoutes.js
    ├── lib/
    │   ├── cloudinary.js          # Cloudinary config
    │   ├── db.js                  # MongoDB connection
    │   └── utils.js               # generateToken
    └── server.js                  # Express app, Socket.io, CORS config
```

---

## License

MIT

---

*Built with React, Node.js, Express, MongoDB, and Socket.io*
