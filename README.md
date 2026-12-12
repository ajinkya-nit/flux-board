<div align="center">

# ⚡ Flux Board

### Think together. Build together.

A real-time collaborative workspace where multiple people can create, organize, and edit ideas together on a shared canvas.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20App-2563EB?style=for-the-badge&logo=vercel&logoColor=white)](https://flux-board-cyan.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Source%20Code-181717?style=for-the-badge&logo=github)](https://github.com/ajinkya-nit/flux-board)

![React](https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=flat&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=flat&logo=socketdotio&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue?style=flat)

</div>

---

## ✨ About the project

**Flux Board** is a full-stack collaborative canvas application built for people who want to think and work visually. Create a board, invite collaborators, and work on the same canvas together. Changes made by one participant are shared with the other connected participants in real time.

The application combines an interactive canvas with real-time communication, authenticated APIs, role-aware collaboration, and persistent board data.

## 🚀 Features

| Feature | Description |
| --- | --- |
| **Shared workspaces** | Create boards and invite other users to collaborate on them. |
| **Live collaboration** | Multiple users can work on the same board, with canvas changes synchronized through Socket.IO. |
| **Live presence and cursors** | See who is currently on a board and follow collaborators' cursor positions. |
| **Interactive canvas** | Add, edit, move, style, and remove sticky notes; connect canvas elements with edges. |
| **Collaboration roles** | Support for **Owner**, **Editor**, and **Viewer** roles. Viewers can observe the board, while editing actions are restricted to owners and editors. |
| **Invitation workflow** | Send collaboration requests and allow recipients to accept or reject invitations. |
| **Automatic saving** | Persist board changes to MongoDB with an 800 ms debounced save. |
| **Activity history** | Record board, node, and edge changes for a board activity feed. |
| **Board thumbnails** | Generate canvas thumbnails and store them using Cloudinary. |
| **PNG export** | Export the canvas as a PNG image. |
| **Authentication** | Use Clerk for client authentication and server-side token verification. |

## 🧰 Tech stack

### Frontend

- **React 19** – component-based user interface
- **Vite 7** – development server and production build tooling
- **React Router** – client-side routing
- **@xyflow/react (React Flow)** – interactive node-based canvas
- **Zustand** – application and canvas state management
- **Socket.IO Client** – real-time communication
- **Clerk** – authentication
- **Tailwind CSS 4** – styling
- **Axios** – HTTP requests
- **html-to-image** – canvas image export

### Backend

- **Node.js** – JavaScript runtime
- **Express 5** – REST API
- **Socket.IO** – real-time collaboration server
- **MongoDB + Mongoose** – persistent storage and data models
- **Clerk** – request authentication and JWT verification
- **Cloudinary** – board thumbnail storage
- **Helmet, CORS, express-rate-limit** – HTTP security and request protection

## 🏗️ Architecture

Flux Board separates standard API operations from real-time collaboration. REST endpoints handle board and user data, while Socket.IO handles live presence, cursors, and canvas updates.

```mermaid
flowchart TB
    U[Collaborators] --> FE[React + Vite Frontend]
    FE --> AUTH[Clerk Authentication]
    FE --> API[Express REST API]
    FE <--> SIO[Socket.IO Server]
    API --> DB[(MongoDB)]
    SIO --> DB
    API --> CL[Cloudinary]

    subgraph Client[Browser]
      FE
    end

    subgraph Server[Backend]
      API
      SIO
    end
```

### Real-time collaboration flow

1. A signed-in user opens a board and connects to the Socket.IO server using a Clerk token.
2. The server verifies the token and checks whether the user owns the board or is an approved collaborator.
3. An authorized user joins that board's Socket.IO room, and their collaboration session is marked active.
4. The server broadcasts presence information to the other participants in the room.
5. Canvas changes and cursor movements are broadcast to collaborators connected to the same board.
6. Canvas state is also saved through the REST API, so board content persists between sessions.

```mermaid
sequenceDiagram
    participant A as Collaborator A
    participant S as Socket.IO Server
    participant DB as MongoDB
    participant B as Collaborator B

    A->>S: Connect with Clerk token
    S->>S: Verify token and board access
    S->>DB: Create/update collaboration session
    S-->>A: presence_updated
    S-->>B: presence_updated
    A->>S: canvas_state_updated
    S-->>B: canvas_state_updated
    A->>S: cursor_moved
    S-->>B: collaborator_cursor
```

### Collaboration events

| Direction | Event | Purpose |
| --- | --- | --- |
| Client → Server | `join_board` | Join an authorized board room. |
| Client → Server | `leave_board` | Leave a board room. |
| Client → Server | `canvas_state_updated` | Broadcast the current nodes and edges. |
| Client → Server | `cursor_moved` | Share a collaborator's cursor position. |
| Client → Server | `node_added`, `node_updated`, `node_deleted`, `node_moved` | Share sticky-note changes. |
| Client → Server | `edge_added`, `edge_deleted` | Share connection changes. |
| Server → Client | `presence_updated` | Send the current active participants. |
| Server → Client | `collaborator_cursor` | Update a collaborator's cursor. |
| Server → Client | `user_joined`, `user_left` | Notify the room when a user joins or leaves. |
| Server → Client | `collaboration_error` | Report collaboration or authorization errors. |

## 📁 Project structure

```text
flux-board/
├── backend/
│   ├── src/
│   │   ├── controllers/       # Request handlers and application logic
│   │   ├── db/                # MongoDB connection
│   │   ├── models/            # Mongoose schemas and models
│   │   ├── routes/            # REST API routes
│   │   ├── utils/             # Socket.IO, auth, Cloudinary and helpers
│   │   ├── app.js             # Express app and middleware
│   │   └── index.js           # Server entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/        # Reusable UI and canvas components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Client-side state management
│   │   ├── pages/             # Application pages
│   │   └── utils/             # Frontend utilities
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## ⚙️ Getting started

Follow these steps to run Flux Board locally.

### Prerequisites

- **Node.js 20.19+** (or Node.js 22.12+)
- **npm 9+**
- A MongoDB database (MongoDB Atlas or a local MongoDB instance)
- A Clerk application with frontend and backend API keys
- A Cloudinary account for board thumbnail uploads

### 1. Clone the repository

```bash
git clone https://github.com/ajinkya-nit/flux-board.git
cd flux-board
```

### 2. Install dependencies

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies in a second terminal:

```bash
cd frontend
npm install
```

### 3. Configure environment variables

Create local environment files from the supplied examples.

**Backend** — from the `backend` directory:

```bash
cp .env.example .env
```

**Frontend** — from the `frontend` directory:

```bash
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

#### Backend environment (`backend/.env`)

At minimum, configure the database and Clerk credentials. Cloudinary credentials are needed for thumbnail uploads.

```env
NODE_ENV=development
PORT=5000
HOST=0.0.0.0

MONGODB_URI=your_mongodb_connection_string
DB_NAME=flux-board-db

CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

CORS_ORIGINS=http://localhost:5173,http://localhost:5174
SOCKET_CORS_ORIGINS=http://localhost:5173,http://localhost:5174
ALLOW_DEV_AUTH_BYPASS=false
```

The backend example also includes optional deployment and hardening settings such as `PUBLIC_BASE_URL`, `TRUST_PROXY`, `JSON_BODY_LIMIT`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`, `CLERK_JWT_KEY`, and `CLERK_AUTHORIZED_PARTIES`. Refer to `backend/.env.example` for the complete list.

> For local development, set `NODE_ENV=development`. Keep development authentication bypass disabled unless you intentionally need it for local testing. Never enable the bypass in production.

#### Frontend environment (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

`VITE_API_BASE_URL` must include the `/api` suffix. `VITE_SOCKET_URL` should point to the backend origin and should not include `/api`.

Do not put secret keys in frontend environment variables. Only the Clerk publishable key belongs in the frontend.

### 4. Start the application

Start the backend from the `backend` directory:

```bash
npm run dev
```

Start the frontend from the `frontend` directory in another terminal:

```bash
npm run dev
```

Open the frontend at:

```text
http://localhost:5173
```

Check backend health at:

```text
http://localhost:5000/api/health
```

## 📜 Available scripts

| Location | Command | Description |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start the backend with nodemon. |
| `backend/` | `npm start` | Start the backend for production. |
| `frontend/` | `npm run dev` | Start the Vite development server. |
| `frontend/` | `npm run build` | Create a production frontend build. |
| `frontend/` | `npm run preview` | Preview the production build locally. |
| `frontend/` | `npm run lint` | Run ESLint. |

## 🔌 API overview

All application routes are mounted under `/api`. Application routes require authentication; the health endpoint is available for service checks.

| Area | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Check backend availability. |
| Users | `POST` | `/api/users` | Create/sync a user profile. |
| Users | `GET` | `/api/users/me` | Get the signed-in user's profile. |
| Users | `GET` | `/api/users/search` | Search users. |
| Users | `GET` | `/api/users/:userId` | Get a user profile. |
| Users | `PUT` | `/api/users/:userId` | Update a user profile. |
| Users | `DELETE` | `/api/users/:userId` | Delete a user profile. |
| Boards | `POST` | `/api/boards` | Create a board. |
| Boards | `GET` | `/api/boards/user/all` | Get the user's boards. |
| Boards | `GET` | `/api/boards/shared/:collaborationId` | Open a shared board. |
| Boards | `GET` | `/api/boards/:boardId` | Get a board. |
| Boards | `PUT` | `/api/boards/:boardId` | Update board details and canvas state. |
| Boards | `DELETE` | `/api/boards/:boardId` | Delete a board. |
| Boards | `PUT` | `/api/boards/:boardId/thumbnail` | Update a board thumbnail. |
| Collaboration | `POST` | `/api/boards/collaborator/add` | Send a collaboration request. |
| Collaboration | `GET` | `/api/boards/collaborator/requests/pending` | Get pending collaboration requests. |
| Collaboration | `POST` | `/api/boards/collaborator/requests/:requestId/respond` | Accept or reject a request. |
| Collaboration | `POST` | `/api/boards/collaborator/remove` | Remove a collaborator. |
| Sessions | `GET` | `/api/collaboration/:boardId/sessions` | Get active board sessions. |
| Sessions | `PUT` | `/api/collaboration/:sessionId/end` | End a collaboration session. |
| Activity | `GET` | `/api/activity/:boardId` | Get board activity history. |
| Activity | `POST` | `/api/activity` | Add an activity entry. |

## 🔐 Security and deployment notes

- Clerk tokens are verified by the backend for authenticated API and Socket.IO connections.
- Socket connections are checked for board membership before joining a board room.
- Editing events are rejected for users with the `viewer` role.
- Helmet, CORS configuration, and rate limiting are applied by the Express server.
- Keep `CLERK_SECRET_KEY` and Cloudinary credentials on the backend only.
- Keep `ALLOW_DEV_AUTH_BYPASS` disabled in production. Development bypass variables should only be used for local development.
- Configure `CORS_ORIGINS`, `SOCKET_CORS_ORIGINS`, and `CLERK_AUTHORIZED_PARTIES` for the deployed frontend origin.
- Use HTTPS for the frontend and backend in production.
- Never commit `.env` files or private credentials.

## 🛠️ Troubleshooting

<details>
<summary><strong>Socket connection or authentication fails</strong></summary>

- Confirm the backend is running.
- Check that `VITE_SOCKET_URL` points to the backend origin.
- Check that the frontend origin is included in `SOCKET_CORS_ORIGINS`.
- Confirm the Clerk session is valid and the token has not expired.
- Check backend logs for socket authentication errors.

</details>

<details>
<summary><strong>Browser reports a CORS error</strong></summary>

Make sure `CORS_ORIGINS` and `SOCKET_CORS_ORIGINS` contain the exact frontend origin, including the correct protocol and port.

</details>

<details>
<summary><strong>Board shows no active collaborators</strong></summary>

- Confirm all participants opened the same board.
- Confirm each participant has an active authenticated session.
- Confirm each participant has been added to the board and has accepted the collaboration request, where applicable.
- Check the backend logs for authorization or socket connection errors.

</details>

<details>
<summary><strong>Port 5000 is already in use</strong></summary>

Stop the process currently using port `5000`, or configure a different backend `PORT` and update the frontend API/socket URLs accordingly.

</details>

## 🗺️ Future improvements

Potential areas to extend the project:

- More granular conflict handling for simultaneous edits.
- Expanded canvas elements and customization options.
- More detailed activity history and collaboration controls.
- Additional automated tests for API permissions and real-time events.

## 📄 License

This project is licensed under the **ISC License**. See the repository's license file for details.

---

<div align="center">

**Flux Board — turn shared ideas into shared work.**

[Live Demo](https://flux-board-cyan.vercel.app/) · [Repository](https://github.com/ajinkya-nit/flux-board)

</div>
