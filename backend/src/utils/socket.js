import { Server } from 'socket.io';
import { User } from '../models/user.model.js';

export const setupSocketIO = (server) => {
  const io = new Server(server, {
    cors: {
      origin: 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.id}`);

    //* BOARD ROOM MANAGEMENT
    //* User joins a specific board room for real-time collaboration
    socket.on('join_board', async (boardId, clerkId) => {
      socket.join(boardId);
      console.log(`📌 User ${socket.id} joined board ${boardId}`);
      
      //* Fetch user data including avatar
      const user = await User.findOne({ clerkId });
      const userData = user ? {
        userId: user._id,
        fullName: user.fullName,
        avatar: user.avatar,
        socketId: socket.id
      } : {
        socketId: socket.id
      };

      //* Notify other users that a new collaborator joined
      socket.to(boardId).emit('user_joined', userData);
    });

    //* User leaves a board room
    socket.on('leave_board', (boardId) => {
      socket.leave(boardId);
      console.log(`👋 User ${socket.id} left board ${boardId}`);
      //* Notify others that user left
      socket.to(boardId).emit('user_left', { socketId: socket.id });
    });

    //* When a sticky note is moved, broadcast new position to all collaborators
    socket.on('node_moved', ({ boardId, nodes }) => {
      socket.to(boardId).emit('nodes_updated', nodes);
    });

    //* When a new sticky note is created
    socket.on('node_added', ({ boardId, node }) => {
      socket.to(boardId).emit('node_added', node);
    });

    //* When a sticky note is deleted
    socket.on('node_deleted', ({ boardId, nodeId }) => {
      socket.to(boardId).emit('node_deleted', nodeId);
    });

    //* When a sticky note's content is updated
    socket.on('node_updated', ({ boardId, nodeId, data }) => {
      socket.to(boardId).emit('node_updated', { nodeId, data });
    });

    //* When a line/connection is drawn between notes
    socket.on('edge_added', ({ boardId, edge }) => {
      socket.to(boardId).emit('edge_added', edge);
    });

    //* When a connection line is removed
    socket.on('edge_deleted', ({ boardId, edgeId }) => {
      socket.to(boardId).emit('edge_deleted', edgeId);
    });

    socket.on('cursor_moved', ({ boardId, cursor, username, color }) => {
      socket.to(boardId).emit('collaborator_cursor', { 
        socketId: socket.id, 
        cursor, 
        username,
        color
      });
    });

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.id}`);
    });
  });

  return io;
};
