import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, Controls, MiniMap, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css'; 
import { useBoardStore } from '../lib/zustand.js';
import StickyNode from '../components/StickyNote';
import { useAuth } from '@clerk/react';
import { useParams } from 'react-router-dom';
import { useAuthenticatedApi } from '../hooks/useAuthenticatedApi.js';
import { buildThumbnailFromCanvasState } from '../utils/canvasThumbnail.js';
import { io } from 'socket.io-client';
import { renderBoardPng } from '../utils/renderBoardPng';
import CanvasHeader from '../components/canvas-page-comp/CanvasHeader';
import CanvasToolbar from '../components/canvas-page-comp/CanvasToolbar';
import CollaboratorCursorsLayer from '../components/canvas-page-comp/CollaboratorCursorsLayer';
import CanvasLoadingOverlay from '../components/canvas-page-comp/CanvasLoadingOverlay';
import { COLORS, FONTS } from '../components/canvas-page-comp/constants';

import CanvasElement from '../components/CanvasElement';
import EditingTools from '../components/EditingTools';
import { dimensions, makeNode } from '../lib/canvasElements';

export default function CanvasPage() {
  const { canvasId } = useParams();
  const { getToken } = useAuth();
  const apiClient = useAuthenticatedApi();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [canvasTitle, setCanvasTitle] = useState('Untitled Canvas');
  const [isLoadingCanvas, setIsLoadingCanvas] = useState(false);
  const hasLoadedCanvasRef = useRef(false);
  const isHydratingCanvasRef = useRef(false);
  const latestCanvasStateRef = useRef({ nodes: [], edges: [] });
  const socketRef = useRef(null);
  const inviteMenuRef = useRef(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isInviteMenuOpen, setIsInviteMenuOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');
  const [inviteStatus, setInviteStatus] = useState('');
  const [myCollaborationId, setMyCollaborationId] = useState('');
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [boardAccessData, setBoardAccessData] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState({
    userDbId: '',
    fullName: 'You',
    avatar: '',
    color: '#2563eb',
  });
  const [collaboratorCursors, setCollaboratorCursors] = useState({});
  const skipRealtimeEmitRef = useRef(false);
  const lastCursorEmitTimeRef = useRef(0);
  const lastCanvasEmitTimeRef = useRef(0);
  const canvasEmitTimeoutRef = useRef(null);

  const currentUserRole = useMemo(() => {
    if (!boardAccessData || !currentUserProfile.userDbId) return 'viewer';
    if ((boardAccessData.owner?._id || boardAccessData.owner) === currentUserProfile.userDbId) return 'owner';
    const collab = boardAccessData.collaborators?.find(c => c.userId === currentUserProfile.userDbId);
    return collab?.role || 'viewer';
  }, [boardAccessData, currentUserProfile.userDbId]);

  const {
    nodes,
    edges,
    setCanvasState,
    resetCanvasState,
    onNodesChange,
    onEdgesChange,
    addStickyNote,
    activeTool,
    setActiveTool,
    selectedColor,
    setSelectedColor,
    setSelectedNodeId,
    deleteSelectedStickyNote,
    selectedNodeId,
    selectedFontFamily,
    setSelectedFontFamily,
    applyFontToSelectedStickyNote,
  } = useBoardStore();
  const { screenToFlowPosition, flowToScreenPosition, getNodesBounds } = useReactFlow();
  const socketServerOrigin = useMemo(() => {
    const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL;
    if (configuredSocketUrl) {
      return configuredSocketUrl.replace(/\/+$/, '');
    }

    try {
      return new URL(apiClient.defaults.baseURL).origin;
    } catch {
      return 'http://localhost:5000';
    }
  }, [apiClient]);

  const mapSessionToOnlineUser = useCallback((session) => {
    const seed = session?.userId || session?.socketId || 'collaborator';
    return {
      id: seed,
      name: session?.fullName || 'Collaborator',
      avatar: session?.userAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`,
    };
  }, []);

  const mapSessionsToCursorState = useCallback((sessions, activeSocketId) => {
    const nextState = {};

    sessions.forEach((session) => {
      if (!session?.socketId || !session?.cursor) return;
      if (activeSocketId && session.socketId === activeSocketId) return;

      nextState[session.socketId] = {
        cursor: session.cursor,
        name: session.fullName || 'Collaborator',
        color: session.color || '#2563eb',
      };
    });

    return nextState;
  }, []);

  const getScreenCursorPosition = useCallback((cursor) => {
    if (!cursor || !Number.isFinite(cursor.x) || !Number.isFinite(cursor.y)) {
      return null;
    }

    if (typeof flowToScreenPosition === 'function') {
      return flowToScreenPosition({ x: cursor.x, y: cursor.y });
    }

    return { x: cursor.x, y: cursor.y };
  }, [flowToScreenPosition]);
  const nodeTypes = useMemo(() => ({ stickyNote: StickyNode, text: CanvasElement, shape: CanvasElement, image: CanvasElement, code: CanvasElement, checklist: CanvasElement, frame: CanvasElement, stroke: CanvasElement }), []);

  const handlePaneClick = useCallback(
    (event) => {
      if (activeTool.startsWith('insert-')) {
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        const node = makeNode(activeTool.slice(7), position);
        useBoardStore.setState(s => ({ nodes: [...s.nodes, node], selectedNodeId: node.id }));
        setActiveTool('pointer');
        return;
      }
      if (activeTool !== 'sticky') return setSelectedNodeId(null);

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addStickyNote(position.x, position.y);
      setActiveTool('pointer');
    },
    [activeTool, addStickyNote, screenToFlowPosition, setActiveTool, setSelectedNodeId]
  );
 
  function dropIntoFrame(_, node, dragged) {
    if (dragged.length > 1 || node.parentId || node.type === 'frame') return;
    const size = dimensions(node);
    const center = { x: node.position.x + size.width / 2, y: node.position.y + size.height / 2 };
    useBoardStore.setState(state => {
      const frame = state.nodes.find(n => n.type === 'frame' && !n.data.collapsed &&
        center.x >= n.position.x && center.x <= n.position.x + n.width &&
        center.y >= n.position.y && center.y <= n.position.y + n.height);
      if (!frame) return state;
      const member = { ...node, parentId: frame.id,
        position: { x: node.position.x - frame.position.x, y: node.position.y - frame.position.y } };
      return { nodes: [...state.nodes.filter(n => n.id !== node.id), member] };
    });
  }

  const handleNodeClick = useCallback(
    (_, node) => {
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      if (currentUserRole === 'viewer' || event.target.closest?.('input, textarea, [contenteditable=true]')) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodeId) {
        event.preventDefault();
        deleteSelectedStickyNote();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUserRole, deleteSelectedStickyNote, selectedNodeId]);

  useEffect(() => {
    let isCancelled = false;

    const loadCanvas = async () => {
      if (!canvasId || canvasId === 'new') {
        resetCanvasState();
        setCanvasTitle('Untitled Canvas');
        hasLoadedCanvasRef.current = false;
        return;
      }

      setIsLoadingCanvas(true);
      hasLoadedCanvasRef.current = false;
      isHydratingCanvasRef.current = true;
      resetCanvasState();

      try {
        const response = await apiClient.get(`/boards/${canvasId}`);
        const board = response?.data?.data;

        if (isCancelled || !board) return;

        setCanvasTitle(board.title || 'Untitled Canvas');
        setBoardAccessData({
          owner: board.owner,
          collaborators: Array.isArray(board.collaborators) ? board.collaborators : []
        });
        setCanvasState({
          nodes: Array.isArray(board.nodes) ? board.nodes : [],
          edges: Array.isArray(board.edges) ? board.edges : [],
        });
      } catch (loadError) {
        if (!isCancelled) {
          console.error('Failed to load canvas:', loadError);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingCanvas(false);
          hasLoadedCanvasRef.current = true;
          setTimeout(() => {
            isHydratingCanvasRef.current = false;
          }, 0);
        }
      }
    };

    loadCanvas();

    return () => {
      isCancelled = true;
    };
  }, [canvasId, apiClient, resetCanvasState, setCanvasState]);

  const saveCanvasData = useCallback(
    async (nextNodes, nextEdges) => {
      if (!canvasId || canvasId === 'new') return;

      try {
        await apiClient.put(`/boards/${canvasId}`, {
          nodes: nextNodes,
          edges: nextEdges,
        });
      } catch (saveError) {
        console.error('Failed to save canvas data:', saveError);
      }
    },
    [canvasId, apiClient]
  );

  useEffect(() => {
    if (!canvasId || canvasId === 'new') return;
    if (!hasLoadedCanvasRef.current || isHydratingCanvasRef.current) return;

    const timer = setTimeout(() => {
      saveCanvasData(nodes, edges);
    }, 800);

    return () => clearTimeout(timer);
  }, [canvasId, nodes, edges, saveCanvasData]);

  useEffect(() => {
    if (!canvasId || canvasId === 'new') return;

    let isCancelled = false;

    const loadMyProfile = async () => {
      try {
        const response = await apiClient.get('/users/me');
        if (isCancelled) return;

        const profile = response?.data?.data || {};
        setMyCollaborationId(profile?.collaborationId || '');
        setCurrentUserProfile((prev) => ({
          ...prev,
          userDbId: profile?._id || '',
          fullName: profile?.fullName || prev.fullName,
          avatar: profile?.avatar || prev.avatar,
        }));
      } catch (error) {
        if (!isCancelled) {
          console.error('Failed to load your collaboration profile:', error);
        }
      }
    };

    loadMyProfile();

    return () => {
      isCancelled = true;
    };
  }, [canvasId, apiClient]);

  useEffect(() => {
    if (!canvasId || canvasId === 'new') return;

    const isDevBypassSession =
      import.meta.env.DEV &&
      import.meta.env.VITE_USE_DEV_AUTH_BYPASS === 'true' &&
      import.meta.env.VITE_DEV_CLERK_ID;

    // Wait for the backend user profile before opening collaboration sockets.
    if (!isDevBypassSession && !currentUserProfile.userDbId) {
      return;
    }

    let isCancelled = false;
    let activeSocket = null;

    const hydratePresence = async () => {
      try {
        const response = await apiClient.get(`/collaboration/${canvasId}/sessions`);
        if (isCancelled) return;

        const sessions = Array.isArray(response?.data?.data) ? response.data.data : [];
        setOnlineUsers(sessions.map(mapSessionToOnlineUser));
        setCollaboratorCursors(mapSessionsToCursorState(sessions, socketRef.current?.id));
      } catch (error) {
        if (!isCancelled) {
          console.error('Failed to load active collaboration sessions:', error);
        }
      }
    };

    hydratePresence();

    const initSocket = async () => {
      const isDevBypass =
        import.meta.env.DEV &&
        import.meta.env.VITE_USE_DEV_AUTH_BYPASS === 'true' &&
        import.meta.env.VITE_DEV_CLERK_ID;

      if (isCancelled) return;

      const socket = io(socketServerOrigin, {
        withCredentials: true,
        transports: ['websocket'],
        auth: async (cb) => {
          if (isDevBypass) {
            cb({
              devClerkId: import.meta.env.VITE_DEV_CLERK_ID,
              ...(import.meta.env.VITE_DEV_AUTH_SHARED_SECRET
                ? { devAuthSecret: import.meta.env.VITE_DEV_AUTH_SHARED_SECRET }
                : {}),
            });
            return;
          }

          try {
            const freshToken = await getToken({ skipCache: true });
            cb(freshToken ? { token: freshToken } : {});
          } catch {
            cb({});
          }
        },
      });

      activeSocket = socket;
      socketRef.current = socket;

      socket.on('connect', () => {
        setInviteStatus('');
        socket.emit('join_board', canvasId);
      });

      socket.on('connect_error', (error) => {
        if (isCancelled) return;
        const message = error?.message || 'Realtime connection failed.';
        setInviteStatus(message);
      });

      socket.on('presence_updated', (sessions) => {
        if (isCancelled) return;
        const safeSessions = Array.isArray(sessions) ? sessions : [];
        setOnlineUsers(safeSessions.map(mapSessionToOnlineUser));
        setCollaboratorCursors(mapSessionsToCursorState(safeSessions, socket.id));

        const mySession = safeSessions.find((session) => {
          const sessionSocketId = String(session?.socketId || '');
          const sessionUserId = String(session?.userId || '');
          const socketMatch = sessionSocketId && sessionSocketId === socket.id;
          const userMatch = currentUserProfile.userDbId && sessionUserId === String(currentUserProfile.userDbId);
          return socketMatch || userMatch;
        });

        if (mySession?.color || mySession?.fullName || mySession?.userAvatar) {
          setCurrentUserProfile((prev) => ({
            ...prev,
            fullName: mySession?.fullName || prev.fullName,
            avatar: mySession?.userAvatar || prev.avatar,
            color: mySession?.color || prev.color,
          }));
        }
      });

      socket.on('canvas_state_updated', ({ nodes: incomingNodes, edges: incomingEdges }) => {
        if (isCancelled) return;
        if (!Array.isArray(incomingNodes) || !Array.isArray(incomingEdges)) return;

        skipRealtimeEmitRef.current = true;
        setCanvasState({
          nodes: incomingNodes,
          edges: incomingEdges,
        });
      });

      socket.on('collaborator_cursor', ({ socketId, cursor, username, color }) => {
        if (isCancelled || !socketId || socketId === socket.id || !cursor) return;

        setCollaboratorCursors((prev) => ({
          ...prev,
          [socketId]: {
            cursor,
            name: username || 'Collaborator',
            color: color || '#2563eb',
          },
        }));
      });

      socket.on('user_left', ({ socketId }) => {
        if (isCancelled || !socketId) return;

        setCollaboratorCursors((prev) => {
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
      });

      socket.on('collaboration_error', (payload) => {
        if (isCancelled) return;
        if (payload?.message) {
          setInviteStatus(payload.message);
        }
      });
    };

    initSocket();

    return () => {
      isCancelled = true;
      const socket = activeSocket || socketRef.current;

      if (!socket) return;

      try {
        socket.emit('leave_board', canvasId);
      } catch {
        // no-op
      }

      socket.disconnect();
      socketRef.current = null;
      setOnlineUsers([]);
      setCollaboratorCursors({});
    };
  }, [
    canvasId,
    apiClient,
    currentUserProfile.userDbId,
    mapSessionToOnlineUser,
    mapSessionsToCursorState,
    setCanvasState,
    socketServerOrigin,
    getToken,
  ]);

  useEffect(() => {
    if (!canvasId || canvasId === 'new') return;
    if (!hasLoadedCanvasRef.current || isHydratingCanvasRef.current) return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    if (skipRealtimeEmitRef.current) {
      skipRealtimeEmitRef.current = false;
      return;
    }

    const now = Date.now();
    const timeSinceLastEmit = now - lastCanvasEmitTimeRef.current;

    const emit = () => {
      socket.emit('canvas_state_updated', {
        boardId: canvasId,
        nodes,
        edges,
      });
      lastCanvasEmitTimeRef.current = Date.now();
    };

    if (canvasEmitTimeoutRef.current) {
      clearTimeout(canvasEmitTimeoutRef.current);
    }

    if (timeSinceLastEmit >= 100) {
      emit();
    } else {
      canvasEmitTimeoutRef.current = setTimeout(emit, 100 - timeSinceLastEmit);
    }
  }, [canvasId, edges, nodes]);

  const handleCanvasMouseMove = useCallback((event) => {
    if (!canvasId || canvasId === 'new') return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    const now = Date.now();
    if (now - lastCursorEmitTimeRef.current < 50) return;
    lastCursorEmitTimeRef.current = now;

    const flowCursor = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    socket.emit('cursor_moved', {
      boardId: canvasId,
      cursor: flowCursor,
    });
  }, [canvasId, screenToFlowPosition]);

  const handleFlowPointerMove = useCallback((event) => {
    if (!event) return;
    handleCanvasMouseMove(event);
  }, [handleCanvasMouseMove]);

  const handleNodeDrag = useCallback((event) => {
    if (!event) return;
    handleCanvasMouseMove(event);
  }, [handleCanvasMouseMove]);

  useEffect(() => {
    if (!isInviteMenuOpen) return;

    const handleOutsideClick = (event) => {
      if (inviteMenuRef.current && !inviteMenuRef.current.contains(event.target)) {
        setIsInviteMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isInviteMenuOpen]);

  const captureAndUploadThumbnail = useCallback(async (snapshotNodes, snapshotEdges) => {
    if (!canvasId || canvasId === 'new') {
      console.log('Skipping thumbnail capture for new canvas');
      return;
    }

    try {
      const base64Image = buildThumbnailFromCanvasState(snapshotNodes, snapshotEdges);
      if (!base64Image) {
        console.warn('Thumbnail canvas could not be created');
        return;
      }

      console.log('Uploading thumbnail...');
      await apiClient.put(`/boards/${canvasId}/thumbnail`, {
        thumbnail: base64Image,
      });
      console.log('✅ Thumbnail saved successfully');
    } catch (error) {
      console.error('Failed to capture or upload thumbnail:', error);
    }
  }, [canvasId, apiClient]);

  useEffect(() => {
    latestCanvasStateRef.current = { nodes, edges };
  }, [nodes, edges]);

  useEffect(() => {
    return () => {
      if (!canvasId || canvasId === 'new' || !hasLoadedCanvasRef.current) return;

      const { nodes: latestNodes, edges: latestEdges } = latestCanvasStateRef.current;
      saveCanvasData(latestNodes, latestEdges);
      captureAndUploadThumbnail(latestNodes, latestEdges);
    };
  }, [canvasId, saveCanvasData, captureAndUploadThumbnail]);

  const [TitleChange, setTitleChange] = useState(canvasTitle);
  
  const handleTitleChange = async () => {
    if (!canvasId || canvasId === 'new') {
      console.log('Cannot update title for new canvas');
      return;
    }
    
    // Don't save if title hasn't changed
    if (TitleChange.trim() === canvasTitle.trim()) {
      console.log('Title unchanged');
      return;
    }
    
    try {
      setIsSavingTitle(true);
      await apiClient.put(`/boards/${canvasId}`, { title: TitleChange });
      setCanvasTitle(TitleChange);
      console.log('✅ Title updated successfully');
    } catch (error) {
      console.error('Failed to update title:', error);
      setTitleChange(canvasTitle);
    } finally {
      setIsSavingTitle(false);
    }
  };

  const handleInviteCollaborator = async () => {
    const collaboratorId = inviteInput.trim();

    if (!canvasId || canvasId === 'new') {
      setInviteStatus('Open a saved canvas before inviting collaborators.');
      return;
    }

    if (!collaboratorId) {
      setInviteStatus('Enter a collaboration ID or user ID.');
      return;
    }

    try {
      setInviteStatus('Sending invite...');
      await apiClient.post('/boards/collaborator/add', {
        boardId: canvasId,
        collaboratorId,
        role: inviteRole,
      });
      setInviteStatus('Invite request sent successfully.');
      setInviteInput('');
    } catch (error) {
      const message = error?.response?.data?.message || 'Failed to add collaborator';
      setInviteStatus(message);
    }
  };

  const handleCopyMyCollaborationId = async () => {
    if (!myCollaborationId) return;

    try {
      await navigator.clipboard.writeText(myCollaborationId);
      setInviteStatus('Your collaboration ID was copied.');
    } catch {
      setInviteStatus(`Copy failed. Your collaboration ID is: ${myCollaborationId}`);
    }
  };
  
  useEffect(() => {
    setTitleChange(canvasTitle);
  }, [canvasTitle]);

  const handleExportImage = async () => {
    const viewport = document.querySelector('.react-flow__viewport');
    if (!viewport || exporting) return;
    setExporting(true);
    setExportError('');
    try {
      const visible = nodes.filter(node => !node.hidden);
      const bounds = visible.length ? getNodesBounds(visible) : { x: 0, y: 0, width: 800, height: 450 };
      const blob = await renderBoardPng(viewport, bounds);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = (canvasTitle || 'Canvas') + '.png';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (error) {
      console.error('PNG export failed', error);
      setExportError('PNG export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="w-screen h-screen bg-gray-50 overflow-hidden" onMouseMove={handleCanvasMouseMove}>
      <CanvasHeader
        inviteMenuProps={{
          inviteMenuRef,
          isInviteMenuOpen,
          setIsInviteMenuOpen,
          myCollaborationId,
          onCopyMyCollaborationId: handleCopyMyCollaborationId,
          inviteInput,
          setInviteInput,
          inviteRole,
          setInviteRole,
          onInviteCollaborator: handleInviteCollaborator,
          inviteStatus,
        }}
        titleInput={TitleChange}
        setTitleInput={setTitleChange}
        canvasTitle={canvasTitle}
        onSaveTitle={handleTitleChange}
        isSavingTitle={isSavingTitle}
        onlineUsers={onlineUsers}
        exporting={exporting}
        onExportImage={handleExportImage}
      />

      {exportError && <p role="alert" className="absolute right-4 top-16 z-20 rounded bg-white p-3 shadow">{exportError}</p>}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={currentUserRole !== 'viewer' ? useBoardStore.getState().connectNotes : undefined}
        isValidConnection={connection => connection.source !== connection.target}
        onPaneMouseMove={handleFlowPointerMove}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={currentUserRole !== 'viewer' ? dropIntoFrame : undefined}
        nodeTypes={nodeTypes}
        onPaneClick={currentUserRole !== 'viewer' ? handlePaneClick : undefined}
        onNodeClick={currentUserRole !== 'viewer' ? handleNodeClick : undefined}
        panOnDrag={activeTool === 'hand' || currentUserRole === 'viewer'}
        selectionOnDrag={activeTool === 'pointer' && currentUserRole !== 'viewer'}
        nodesDraggable={currentUserRole !== 'viewer'}
        nodesConnectable={currentUserRole !== 'viewer'}
        elementsSelectable={currentUserRole !== 'viewer'}
        fitView 
      >
        <Background color="#ccc" gap={16} size={1} />
        <Controls className="bg-white shadow-md rounded-md" />
        <MiniMap zoomable pannable nodeColor={(node) => node.data?.color || '#ccc'} />
      </ReactFlow>

      {currentUserRole !== 'viewer' && <EditingTools />}
      <CollaboratorCursorsLayer
        collaboratorCursors={collaboratorCursors}
        getScreenCursorPosition={getScreenCursorPosition}
      />

      <CanvasLoadingOverlay isLoadingCanvas={isLoadingCanvas} />

      {currentUserRole !== 'viewer' && (
        <CanvasToolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          hasSelection={Boolean(selectedNodeId)}
          selectedColor={(activeTool !== 'sticky' && nodes.find(node => node.id === selectedNodeId)?.data.color) || selectedColor}
          setSelectedColor={setSelectedColor}
          selectedFontFamily={nodes.find(node => node.id === selectedNodeId)?.data.fontFamily || selectedFontFamily}
          setSelectedFontFamily={setSelectedFontFamily}
          applyFontToSelectedStickyNote={applyFontToSelectedStickyNote}
          deleteSelectedStickyNote={deleteSelectedStickyNote}
          colors={COLORS}
          fonts={FONTS}
        />
      )}

    </div>
  );
}
