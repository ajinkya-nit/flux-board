import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReactFlow, Background, Controls, MiniMap, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css'; 
import { MousePointer2, Hand, StickyNote, Type, Trash2 } from 'lucide-react';
import { useBoardStore } from '../lib/zustand.js';
import StickyNode from '../components/StickyNote';
import OnlineUsers from '../components/OnlineUsers';
import { UserButton } from '@clerk/react';
import { PiNotePencil } from "react-icons/pi";
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthenticatedApi } from '../hooks/useAuthenticatedApi.js';
import html2canvas from 'html2canvas';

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
  const navigate = useNavigate();
  const apiClient = useAuthenticatedApi();
  const [showCreateModal, setShowCreateModal] = useState(canvasId === 'new');
  const [canvasTitle, setCanvasTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const {
    nodes,
    edges,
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
  const { screenToFlowPosition } = useReactFlow();

  // Mock data for online users (in a real app, this would come from your backend/store)
  const onlineUsers = [
    { name: 'You', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=1' },
    { name: 'Alice', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=2' },
    { name: 'Bob', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=3' },
  ];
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

  const captureAndUploadThumbnail = async () => {
    if (canvasId === 'new' || !canvasId) return;

    try {
      const reactFlowElement = document.querySelector('.react-flow__renderer');
      if (!reactFlowElement) return;

      const canvas = await html2canvas(reactFlowElement, {
        backgroundColor: '#f9fafb',
        scale: 0.5,
        logging: false,
      });

      canvas.toBlob(async (blob) => {
        const formData = new FormData();
        formData.append('thumbnail', blob, 'thumbnail.png');

        await apiClient.put(`/boards/${canvasId}/thumbnail`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        console.log('Thumbnail saved successfully');
      });
    } catch (error) {
      console.error('Failed to capture or upload thumbnail:', error);
    }
  };

  useEffect(() => {
    return () => {
      captureAndUploadThumbnail();
    };
  }, [canvasId, apiClient]);

  return (
    <div className="w-screen h-screen bg-gray-50 overflow-hidden">
      
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between z-10 pointer-events-none">
        <div className="flex items-center bg-white/95 backdrop-blur-lg rounded-lg shadow-sm border border-gray-200/80 pointer-events-auto cursor-pointer px-3 gap-2 py-2 hover:shadow-md hover:bg-white transition-all duration-200" style={{boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)'}}>
            <PiNotePencil size={18} className="text-gray-600"/>
            <h1 className="text-sm font-semibold text-gray-900">
                Untitled Canvas
            </h1>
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