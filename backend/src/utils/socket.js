import { Server } from 'socket.io';
import { verifyToken } from '@clerk/backend';
import { User } from '../models/user.model.js';
import { Board } from '../models/board.model.js';
import { CollaborationSession } from '../models/collaborationSession.model.js';

const CURSOR_COLORS = ['#2563eb', '#dc2626', '#059669', '#7c3aed', '#d97706', '#db2777', '#0891b2'];

const parseCsvList = (rawValue, fallback = []) => {
  if (!rawValue || typeof rawValue !== 'string') {
    return fallback;
  }

  const values = rawValue
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return values.length > 0 ? values : fallback;
};

const getAllowedSocketOrigins = () => {
  const configuredOrigins = process.env.SOCKET_CORS_ORIGINS || process.env.CORS_ORIGINS;
  return parseCsvList(configuredOrigins, ['http://localhost:5173', 'http://localhost:5174']);
};

const getAuthorizedParties = () => parseCsvList(process.env.CLERK_AUTHORIZED_PARTIES, []);

const isDevSocketBypassEnabled = () =>
  process.env.NODE_ENV === 'development' && process.env.ALLOW_DEV_AUTH_BYPASS === 'true';

const hasValidDevSocketSecret = (providedSecret = '') => {
  const expectedSecret = (process.env.DEV_AUTH_SHARED_SECRET || '').trim();
  return !expectedSecret || providedSecret === expectedSecret;
};

const normalizeToken = (token = '') => {
  const trimmed = String(token).trim();
  if (!trimmed) return '';
  return trimmed.startsWith('Bearer ') ? trimmed.slice('Bearer '.length).trim() : trimmed;
};

const resolveSocketClerkId = async (socket) => {
  const handshakeAuth = socket.handshake?.auth || {};

  if (isDevSocketBypassEnabled()) {
    const devClerkId = String(handshakeAuth.devClerkId || '').trim();
    const devAuthSecret = String(handshakeAuth.devAuthSecret || '').trim();

    if (devClerkId && hasValidDevSocketSecret(devAuthSecret)) {
      return devClerkId;
    }
  }

  const tokenFromAuth = normalizeToken(handshakeAuth.token);
  const tokenFromHeader = normalizeToken(socket.handshake?.headers?.authorization || '');
  const token = tokenFromAuth || tokenFromHeader;
  if (!token) {
    throw new Error('Missing socket auth token');
  }

  const tokenPayload = await verifyToken(token, {
    secretKey: process.env.CLERK_SECRET_KEY,
    jwtKey: process.env.CLERK_JWT_KEY,
    ...(getAuthorizedParties().length > 0 ? { authorizedParties: getAuthorizedParties() } : {}),
  });

  const clerkId = String(tokenPayload?.sub || '').trim();
  if (!clerkId) {
    throw new Error('Invalid socket token payload');
  }

  return clerkId;
};

const pickCursorColor = (seed = '') => {
  const source = String(seed || 'flux-board');
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash << 5) - hash + source.charCodeAt(i);
    hash |= 0;  
  }

  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
};

const toPresencePayload = (session) => ({
  sessionId: session._id,
  boardId: session.boardId,
  userId: session.userId,
  socketId: session.socketId,
  fullName: session.fullName,
  userAvatar: session.userAvatar,
  color: session.color,
  cursor: session.cursor,
  isActive: session.isActive,
  lastActivity: session.lastActivity,
});

export const setupSocketIO = (server) => {
  const io = new Server(server, {
    cors: {
      origin: getAllowedSocketOrigins(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const clerkId = await resolveSocketClerkId(socket);
      socket.data.clerkId = clerkId;
      next();
    } catch (error) {
      console.error('Socket authentication failed:', error.message);
      next(new Error('Unauthorized socket connection'));
    }
  });

  const socketHasBoardAccess = (socket, boardId) => {
    const resolvedBoardId = String(boardId || '').trim();
    if (!resolvedBoardId) return false;

    return socket.data.boardId === resolvedBoardId && socket.rooms.has(resolvedBoardId);
  };

  const emitBoardPresence = async (boardId) => {
    const sessions = await CollaborationSession.find({ boardId, isActive: true })
      .sort({ updatedAt: -1 })
      .lean();

    // Map sessions to presence payload, defaulting cursor to null since we don't save it anymore
    const payloads = sessions.map(session => ({
      ...toPresencePayload(session),
      cursor: null 
    }));
    io.to(boardId).emit('presence_updated', payloads);
  };

  const lastSessionTouchMap = new Map();

  const touchSession = async (socketId) => {
    const now = Date.now();
    const lastTouch = lastSessionTouchMap.get(socketId) || 0;
    
    // Only update DB at most once every 30 seconds per socket
    if (now - lastTouch < 30000) return;
    
    lastSessionTouchMap.set(socketId, now);

    try {
      await CollaborationSession.findOneAndUpdate(
        { socketId },
        { $set: { isActive: true, lastActivity: new Date() } },
        { new: false }
      );
    } catch (error) {
      console.warn('touchSession error:', error.message);
    }
  };

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.id}`);

    //* BOARD ROOM MANAGEMENT
    //* User joins a specific board room for real-time collaboration
    socket.on('join_board', async (boardId) => {
      try {
        const resolvedBoardId = String(boardId || '').trim();
        const clerkId = String(socket.data.clerkId || '').trim();

        if (!resolvedBoardId || !clerkId) {
          socket.emit('collaboration_error', { message: 'Missing boardId or clerkId' });
          return;
        }

        const user = await User.findOne({ clerkId });
        if (!user) {
          socket.emit('collaboration_error', { message: 'User not found for collaboration session' });
          return;
        }

        const board = await Board.findById(resolvedBoardId).select('owner collaborators');
        if (!board) {
          socket.emit('collaboration_error', { message: 'Board not found' });
          return;
        }

        const isOwner = board.owner.toString() === user._id.toString();
        const collaboratorRecord = board.collaborators.find(
          (collaborator) => collaborator.userId?.toString() === user._id.toString()
        );

        if (!isOwner && !collaboratorRecord) {
          socket.emit('collaboration_error', { message: 'Not authorized to collaborate on this board' });
          return;
        }

        const role = isOwner ? 'owner' : (collaboratorRecord?.role || 'editor');

        socket.join(resolvedBoardId);
        socket.data.boardId = resolvedBoardId;
        socket.data.userId = user._id.toString();
        socket.data.fullName = user.fullName || 'Collaborator';
        socket.data.color = pickCursorColor(user._id.toString());
        socket.data.role = role;

        const session = await CollaborationSession.findOneAndUpdate(
          { boardId: resolvedBoardId, userId: user._id },
          {
            $set: {
              socketId: socket.id,
              fullName: user.fullName || 'Collaborator',
              userAvatar: user.avatar || '',
              color: pickCursorColor(user._id.toString()),
              isActive: true,
              lastActivity: new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );

        console.log(`📌 User ${socket.id} joined board ${resolvedBoardId}`);
        socket.to(resolvedBoardId).emit('user_joined', toPresencePayload(session));
        await emitBoardPresence(resolvedBoardId);
      } catch (error) {
        console.error('join_board error:', error.message);
        socket.emit('collaboration_error', { message: 'Failed to join collaboration board' });
      }
    });

    //* User leaves a board room
    socket.on('leave_board', async (boardId) => {
      try {
        const resolvedBoardId = String(boardId || socket.data.boardId || '').trim();
        if (!resolvedBoardId) return;

        socket.leave(resolvedBoardId);

        await CollaborationSession.findOneAndUpdate(
          { socketId: socket.id, boardId: resolvedBoardId },
          { $set: { isActive: false, lastActivity: new Date() } },
          { new: false }
        );

        console.log(`👋 User ${socket.id} left board ${resolvedBoardId}`);
        socket.to(resolvedBoardId).emit('user_left', { socketId: socket.id });
        await emitBoardPresence(resolvedBoardId);
      } catch (error) {
        console.error('leave_board error:', error.message);
      }
    });

    //* When a sticky note is moved, broadcast new position to all collaborators
    socket.on('node_moved', async ({ boardId, nodes }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('nodes_updated', nodes);
    });

    //* Broadcast full canvas state for reliable real-time sync
    socket.on('canvas_state_updated', async ({ boardId, nodes, edges }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      if (!boardId || !Array.isArray(nodes) || !Array.isArray(edges)) return;
      await touchSession(socket.id);
      socket.to(boardId).emit('canvas_state_updated', { nodes, edges });
    });

    //* When a new sticky note is created
    socket.on('node_added', async ({ boardId, node }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('node_added', node);
    });

    //* When a sticky note is deleted
    socket.on('node_deleted', async ({ boardId, nodeId }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('node_deleted', nodeId);
    });

    //* When a sticky note's content is updated
    socket.on('node_updated', async ({ boardId, nodeId, data }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('node_updated', { nodeId, data });
    });

    //* When a line/connection is drawn between notes
    socket.on('edge_added', async ({ boardId, edge }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('edge_added', edge);
    });

    //* When a connection line is removed
    socket.on('edge_deleted', async ({ boardId, edgeId }) => {
      if (!socketHasBoardAccess(socket, boardId) || socket.data.role === 'viewer') return;
      await touchSession(socket.id);
      socket.to(boardId).emit('edge_deleted', edgeId);
    });

    socket.on('cursor_moved', ({ boardId, cursor }) => {
      if (!socketHasBoardAccess(socket, boardId)) return;
      if (!boardId || !cursor || !Number.isFinite(cursor.x) || !Number.isFinite(cursor.y)) {
        return;
      }

      touchSession(socket.id); // Non-blocking throttle

      socket.to(boardId).emit('collaborator_cursor', {
        socketId: socket.id,
        cursor,
        username: socket.data.fullName || 'Collaborator',
        color: socket.data.color || '#2563eb',
      });
    });

    socket.on('disconnect', async () => {
      try {
        lastSessionTouchMap.delete(socket.id);
        
        const activeSessions = await CollaborationSession.find({ socketId: socket.id, isActive: true })
          .select('boardId')
          .lean();

        await CollaborationSession.updateMany(
          { socketId: socket.id, isActive: true },
          { $set: { isActive: false, lastActivity: new Date() } }
        );

        const boardIds = [...new Set(activeSessions.map((session) => session.boardId?.toString()).filter(Boolean))];
        await Promise.all(boardIds.map((boardId) => emitBoardPresence(boardId)));
      } catch (error) {
        console.error('disconnect session cleanup error:', error.message);
      }

      console.log(`❌ User disconnected: ${socket.id}`);
    });
  });

  return io;
};
