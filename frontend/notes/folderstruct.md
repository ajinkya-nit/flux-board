frontend/
├── public/                 # Static assets (favicon, manifest, external SVGs)
├── src/
│   ├── assets/             # Project-specific visual assets (fonts, local images)
│   │
│   ├── components/         # Reusable, "dumb" UI components used everywhere
│   │   ├── ui/             # Standardized generic UI (Button, Modal, Input, Spinner)
│   │   └── layout/         # Wrappers (Navbar, Footer, Sidebar)
│   │
│   ├── features/           # Modular code grouped by feature domains (The Core)
│   │   ├── auth/           # Clerk wrappers, protected route logic
│   │   ├── dashboard/      # Board grid, create board modal, search logic
│   │   └── canvas/         # EVERYTHING related to React Flow and the spatial board
│   │       ├── components/ # Custom React Flow Nodes (StickyNote, Shape, Cursor)
│   │       ├── hooks/      # Canvas-specific hooks (e.g., useCanvasPanZoom)
│   │       └── utils/      # Geometry/math helpers for node positioning
│   │
│   ├── hooks/              # Global custom hooks
│   │   └── useSocket.ts    # Custom hook to manage the Socket.io connection instance
│   │
│   ├── lib/                # Third-party library initializations and utilities
│   │   ├── socket.ts       # Socket.io client configuration
│   │   └── axios.ts        # Configured API client with Clerk token interceptors
│   │
│   ├── pages/              # The actual route components (Entry points)
│   │   ├── LandingPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── CanvasPage.tsx
│   │
│   ├── store/              # Zustand state management
│   │   ├── useBoardStore.ts# State for the currently active board (nodes, edges)
│   │   └── useUserStore.ts # Global user preferences
│   │
│   ├── types/              # Global TypeScript definitions
│   │   ├── database.d.ts   # Interfaces matching your MongoDB models
│   │   └── canvas.d.ts     # Interfaces for Custom Nodes and Socket events
│   │
│   ├── App.tsx             # Main routing logic and ClerkProvider wrapping
│   ├── main.tsx            # Vite DOM rendering entry point
│   └── index.css           # Tailwind directives and global CSS resets
│
├── .env.local              # Environment variables (Clerk keys, API URLs)
├── package.json
├── tsconfig.json
└── vite.config.ts