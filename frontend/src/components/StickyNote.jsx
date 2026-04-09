import { Handle, Position } from '@xyflow/react';
import { useBoardStore } from '../lib/zustand.js';

export default function StickyNode({ id, data }) {
  const activeTool = useBoardStore((state) => state.activeTool);
  const updateStickyNoteText = useBoardStore((state) => state.updateStickyNoteText);

  return (
    <div 
      className="relative shadow-lg rounded-md border border-gray-200/50 min-w-[200px] min-h-[200px] flex flex-col"
      style={{ backgroundColor: data.color }} // Yellow by default
    >
      {/* Handles are required by React Flow for connecting lines.
        We'll hide them for now unless you hover over the note. 
      */}
      <Handle type="target" position={Position.Top} className="opacity-0 hover:opacity-100" />
      
      {/* The sticky note header (drag handle) */}
      <div className="h-6 w-full bg-black/5 rounded-t-md cursor-grab active:cursor-grabbing border-b border-black/5"></div>
      
      {/* The text area */}
      <textarea
        className="flex-1 w-full p-3 bg-transparent resize-none outline-none text-gray-800 placeholder-gray-500 font-medium"
        placeholder="Type something..."
        value={data.text}
        style={{ fontFamily: data.fontFamily || "'Inter', sans-serif" }}
        readOnly={activeTool !== 'text'}
        onChange={(e) => updateStickyNoteText(id, e.target.value)}
        // When typing, stop React Flow from panning the camera
        onKeyDown={(e) => e.stopPropagation()} 
      />

      <Handle type="source" position={Position.Bottom} className="opacity-0 hover:opacity-100" />
    </div>
  );
}