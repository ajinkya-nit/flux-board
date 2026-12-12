import { releaseFrame } from './canvasElements.js'
import {create} from 'zustand'
import { addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react'



export const useBoardStore = create((set,get) => ({
    boards: [],
    isLoading: false,
    setBoards: (newBoards) => set({ boards: newBoards }),
    setLoading: (loadingStatus) => set({ isLoading: loadingStatus }),

    nodes: [],
    edges: [],
    setCanvasState: ({ nodes = [], edges = [] }) => set({
        nodes,
        edges,
        selectedNodeId: nodes.some(node => node.id === get().selectedNodeId) ? get().selectedNodeId : null,
    }),
    resetCanvasState: () => set({
        nodes: [],
        edges: [],
        selectedNodeId: null,
    }),

    onNodesChange: (changes) => {
        set({
            nodes: applyNodeChanges(changes, get().nodes)
        })
    },
    connectNotes: connection => set(state => ({
        edges: addEdge(connection, state.edges),
    })),
    addComment: (id, comment) => set(state => ({
        nodes: state.nodes.map(node => node.id === id
            ? { ...node, data: { ...node.data, comments: [...(node.data.comments || []), comment] } }
            : node),
    })),
    onEdgesChange: (changes) => {
        set({
            edges: applyEdgeChanges(changes, get().edges)
        })
    },
    selectedNodeId: null,
    setSelectedNodeId: (nodeId) => set({ selectedNodeId: nodeId }),
    addStickyNote: (x,y) => {
        const {nodes, selectedColor, selectedFontFamily} = get()
        const newNode = {
            id: crypto.randomUUID(),
            type: 'stickyNote',
            position: {x,y},
            data: {text: '', color: selectedColor, fontFamily: selectedFontFamily}
        };
        set({nodes: [...nodes, newNode], selectedNodeId: newNode.id})
    },
    updateStickyNoteText: (nodeId, text) => {
        const { nodes } = get();
        set({
            nodes: nodes.map((node) =>
                node.id === nodeId
                    ? { ...node, data: { ...node.data, text } }
                    : node
            ),
        });
    },
    deleteSelectedStickyNote: () => {
        const { nodes, selectedNodeId } = get();
        if (!selectedNodeId) return;
        set({
            edges: get().edges.filter(edge => edge.source !== selectedNodeId && edge.target !== selectedNodeId),
            nodes: nodes.find(node => node.id === selectedNodeId)?.type === 'frame'
                ? releaseFrame(nodes, nodes.find(node => node.id === selectedNodeId))
                : nodes.filter((node) => node.id !== selectedNodeId),
            selectedNodeId: null,
        });
    },
    selectedFontFamily: "'Inter', sans-serif",
    setSelectedFontFamily: (fontFamily) => set({ selectedFontFamily: fontFamily }),
    applyFontToSelectedStickyNote: (fontFamily) => {
        const { nodes, selectedNodeId } = get();
        if (!selectedNodeId) return;
        set({
            nodes: nodes.map((node) =>
                node.id === selectedNodeId
                    ? { ...node, data: { ...node.data, fontFamily } }
                    : node
            ),
        });
    },

    activeTool: 'pointer',
    selectedColor: '#fef08a',
    setActiveTool: (tool) => set({ activeTool: tool }),
    setSelectedColor: (color) => set(state => ({
        selectedColor: color,
        nodes: state.activeTool === 'sticky' ? state.nodes : state.nodes.map(node =>
            node.id === state.selectedNodeId ? { ...node, data: { ...node.data, color } } : node),
    })),

}))


//*Think of Zustand as a cloud variable that floats above your entire React app. 
//*Any component can pull boards down to display them, and any component can call setBoards
// * to update them. When setBoards is called, React automatically re-renders any component that is currently looking at the boards variable.