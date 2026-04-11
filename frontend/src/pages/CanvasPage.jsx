import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, Controls, MiniMap, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css'; 
import { MousePointer2, Hand, StickyNote, Type, Trash2, UserPlus, X, Copy } from 'lucide-react';
import { useBoardStore } from '../lib/zustand.js';
import StickyNode from '../components/StickyNote';
import OnlineUsers from '../components/OnlineUsers';
import { UserButton, useAuth } from '@clerk/react';
import { PiNotePencil } from "react-icons/pi";
import { useParams } from 'react-router-dom';
import { useAuthenticatedApi } from '../hooks/useAuthenticatedApi.js';
import { buildThumbnailFromCanvasState } from '../utils/canvasThumbnail.js';
import { io } from 'socket.io-client';

const COLORS = [
  { name: 'Yellow', hex: '#fef08a' }, // Tailwind yellow-200
  { name: 'Blue', hex: '#bfdbfe' },   // Tailwind blue-200
  { name: 'Green', hex: '#bbf7d0' },  // Tailwind green-200
  { name: 'Pink', hex: '#fbcfe8' },   // Tailwind pink-200
  { name: 'Purple', hex: '#e9d5ff' }, // Tailwind purple-200
];

const FONTS = [
  { name: 'Inter', family: "'Inter', sans-serif" },
  { name: 'Poppins', family: "'Poppins', sans-serif" },
  { name: 'Merriweather', family: "'Merriweather', serif" },
  { name: 'Fira Sans', family: "'Fira Sans', sans-serif" },
  { name: 'Caveat', family: "'Caveat', cursive" },
];

export default function CanvasPage() {
  const { canvasId } = useParams();
  const { userId } = useAuth();
  const apiClient = useAuthenticatedApi();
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
  const [inviteStatus, setInviteStatus] = useState('');
  const [myCollaborationId, setMyCollaborationId] = useState('');
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState({
    userDbId: '',
    fullName: 'You',
    avatar: '',
    color: '#2563eb',
  });
  const [collaboratorCursors, setCollaboratorCursors] = useState({});
  const skipRealtimeEmitRef = useRef(false);
  const lastCursorEmitTimeRef = useRef(0);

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
  const { screenToFlowPosition, flowToScreenPosition } = useReactFlow();
  const socketServerOrigin = useMemo(() => {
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
  const nodeTypes = useMemo(() => ({ stickyNote: StickyNode }), []);

  const handlePaneClick = useCallback(
    (event) => {
      if (activeTool !== 'sticky') return;

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addStickyNote(position.x, position.y);
      setActiveTool('pointer');
    },
    [activeTool, addStickyNote, screenToFlowPosition, setActiveTool]
  );
 
  const handleNodeClick = useCallback(
    (_, node) => {
      setSelectedNodeId(node.id);
      if (activeTool === 'text') {
        setTimeout(() => {
          const selectedNode = document.querySelector(`[data-id='${node.id}'] textarea`);
          if (selectedNode) selectedNode.focus();
        }, 0);
      }
    },
    [activeTool, setSelectedNodeId]
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodeId) {
        event.preventDefault();
        deleteSelectedStickyNote();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelectedStickyNote, selectedNodeId]);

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

    const effectiveClerkId = userId || import.meta.env.VITE_DEV_CLERK_ID || '';
    if (!effectiveClerkId) return;

    let isCancelled = false;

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

    const socket = io(socketServerOrigin, {
      withCredentials: true,
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_board', canvasId, effectiveClerkId);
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

    return () => {
      isCancelled = true;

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
    userId,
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

    socket.emit('canvas_state_updated', {
      boardId: canvasId,
      nodes,
      edges,
    });
  }, [canvasId, edges, nodes]);

  const handleCanvasMouseMove = useCallback((event) => {
    if (!canvasId || canvasId === 'new') return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    const now = Date.now();
    if (now - lastCursorEmitTimeRef.current < 40) return;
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
      });
      setInviteStatus('Collaborator added successfully.');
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

  return (
    <div className="w-screen h-screen bg-gray-50 overflow-hidden" onMouseMove={handleCanvasMouseMove}>
      
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <div className="relative" ref={inviteMenuRef}>
            <button
              type="button"
              onClick={() => setIsInviteMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/95 backdrop-blur-lg border border-gray-200/80 shadow-sm text-sm font-medium text-gray-700 hover:bg-white transition-all duration-200"
            >
              <UserPlus size={16} />
              Invite
            </button>

            {isInviteMenuOpen && (
              <div className="absolute top-12 left-0 w-80 rounded-xl border border-gray-200 bg-white shadow-xl p-3 z-30">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">Invite Collaborator</h3>
                  <button
                    type="button"
                    onClick={() => setIsInviteMenuOpen(false)}
                    className="p-1 rounded hover:bg-gray-100 text-gray-500"
                  >
                    <X size={14} />
                  </button>
                </div>

                <p className="text-xs text-gray-600 mt-2">
                  Share your collaboration ID, or enter someone else's collaboration ID below.
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 text-xs px-2 py-1.5 rounded border border-gray-200 bg-gray-50 text-gray-700 truncate">
                    {myCollaborationId || 'Loading collaboration ID...'}
                  </div>
                  <button
                    type="button"
                    disabled={!myCollaborationId}
                    onClick={handleCopyMyCollaborationId}
                    className="p-2 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    title="Copy your collaboration ID"
                  >
                    <Copy size={14} />
                  </button>
                </div>

                <div className="mt-3">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Collaborator ID
                  </label>
                  <input
                    type="text"
                    value={inviteInput}
                    onChange={(event) => setInviteInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleInviteCollaborator();
                      }
                    }}
                    placeholder="Paste collaboration ID or user ID"
                    className="w-full px-2.5 py-2 rounded border border-gray-300 text-sm text-gray-800 outline-none focus:border-blue-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleInviteCollaborator}
                  className="mt-3 w-full py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Add To Board
                </button>

                {!!inviteStatus && (
                  <p className="mt-2 text-xs text-gray-600">{inviteStatus}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center bg-white/95 backdrop-blur-lg rounded-lg shadow-sm border border-gray-200/80 px-3 gap-2 py-2 hover:shadow-md hover:bg-white transition-all duration-200" style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}>
            <button
              type="button"
              onClick={handleTitleChange}
              disabled={isSavingTitle}
              className="text-gray-600 hover:text-gray-800 disabled:opacity-50 cursor-pointer"
              title="Save title"
            >
              <PiNotePencil size={18} />
            </button>
            <input
              type="text"
              value={TitleChange}
              onChange={(e) => setTitleChange(e.target.value)}
              onBlur={() => setTitleChange(canvasTitle)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleTitleChange();
                }
              }}
              className="text-sm font-semibold text-gray-900 bg-transparent outline-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-4 pointer-events-auto">
          <OnlineUsers users={onlineUsers} />
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneMouseMove={handleFlowPointerMove}
        onNodeDrag={handleNodeDrag}
        nodeTypes={nodeTypes}
        onPaneClick={handlePaneClick}
        onNodeClick={handleNodeClick}
        panOnDrag={activeTool === 'hand'}
        selectionOnDrag={activeTool === 'pointer'}
        fitView 
      >
        <Background color="#ccc" gap={16} size={1} />
        <Controls className="bg-white shadow-md rounded-md" />
        <MiniMap zoomable pannable nodeColor={(node) => node.data?.color || '#ccc'} />
      </ReactFlow>

      <div className="absolute inset-0 z-20 pointer-events-none">
        {Object.entries(collaboratorCursors).map(([socketId, cursorData]) => {
          const screenCursor = getScreenCursorPosition(cursorData.cursor);
          if (!screenCursor) return null;

          return (
            <div
              key={socketId}
              className="absolute"
              style={{
                transform: `translate(${screenCursor.x}px, ${screenCursor.y}px)`,
              }}
            >
              <div className="-translate-x-1 -translate-y-1">
                <MousePointer2
                  size={16}
                  style={{ color: cursorData.color || '#2563eb', fill: cursorData.color || '#2563eb' }}
                />
                <div
                  className="mt-1 px-2 py-0.5 text-[10px] rounded text-white shadow"
                  style={{ backgroundColor: cursorData.color || '#2563eb' }}
                >
                  {cursorData.name}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isLoadingCanvas && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 rounded-lg bg-white/90 border border-gray-200 shadow text-sm text-gray-700">
            Loading canvas...
          </div>
        </div>
      )}

      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10 flex flex-col items-center gap-3">
        {activeTool === 'sticky' && (
          <div className="bg-white px-3 py-2 rounded-xl shadow-lg border border-gray-100 flex gap-2">
            {COLORS.map((color) => (
              <button
                key={color.name}
                onClick={() => setSelectedColor(color.hex)}
                className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                  selectedColor === color.hex ? 'border-gray-800 scale-110' : 'border-transparent shadow-inner'
                }`}
                style={{ backgroundColor: color.hex }}
                title={`Select ${color.name}`}
              />
            ))}
          </div>
        )}

        {activeTool === 'text' && (
          <div className="bg-white px-3 py-2 rounded-xl shadow-lg border border-gray-100 flex items-center gap-2">
            {FONTS.map((font) => (
              <button
                key={font.name}
                onClick={() => {
                  setSelectedFontFamily(font.family);
                  applyFontToSelectedStickyNote(font.family);
                }}
                className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
                  selectedFontFamily === font.family
                    ? 'border-gray-800 bg-gray-100 text-gray-900'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
                style={{ fontFamily: font.family }}
                title={`Use ${font.name}`}
              >
                {font.name}
              </button>
            ))}
          </div>
        )}

        <div className="bg-white shadow-xl border border-gray-200 rounded-full px-3 py-2 flex items-center gap-1">
          <ToolButton
            icon={<MousePointer2 size={20} />}
            isActive={activeTool === 'pointer'}
            onClick={() => setActiveTool('pointer')}
            tooltip="Select (V)"
          />

          <ToolButton
            icon={<Hand size={20} />}
            isActive={activeTool === 'hand'}
            onClick={() => setActiveTool('hand')}
            tooltip="Pan (H)"
          />

          <div className="w-px h-6 bg-gray-200 mx-1"></div>

          <ToolButton
            icon={<StickyNote size={20} />}
            isActive={activeTool === 'sticky'}
            onClick={() => setActiveTool('sticky')}
            tooltip="Sticky Note (S)"
          />

          <ToolButton
            icon={<Type size={20} />}
            isActive={activeTool === 'text'}
            onClick={() => setActiveTool('text')}
            tooltip="Text (T)"
          />

          <ToolButton
            icon={<Trash2 size={20} />}
            isActive={false}
            onClick={() => deleteSelectedStickyNote()}
            tooltip="Delete Selected Note (Del)"
          />
        </div>
      </div>

    </div>
  );
}

function ToolButton({ icon, isActive, onClick, tooltip }) {
  return (
    <button
      onClick={onClick}
      title={tooltip}
      className={`p-2.5 rounded-full transition-colors flex items-center justify-center ${
        isActive
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      {icon}
    </button>
  );
}