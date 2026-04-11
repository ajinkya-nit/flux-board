import React, { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'motion/react';
import { MousePointer2 } from 'lucide-react';

const INITIAL_NOTES = [
  {
    id: '1',
    text: 'Map out the system architecture for Q4 expansion.',
    category: 'ARCHITECTURE',
    color: 'bg-[#FEF9C3]', // Yellow
    x: 10,
    y: 15,
    rotation: -2,
  },
  {
    id: '2',
    text: 'Finalize the WebSocket handle logic for ultra-low latency.',
    category: 'DEV OPS',
    color: 'bg-[#DBEAFE]', // Blue
    x: 65,
    y: 25,
    rotation: 3,
  },
  {
    id: '3',
    text: 'User research findings from the architecture firm pilot.',
    category: 'RESEARCH',
    color: 'bg-[#E0E7FF]', // Indigo/Light Blue
    x: 35,
    y: 60,
    rotation: 1,
  },
];

const INITIAL_CURSORS = [
  { id: 'alex', name: 'Alex', color: '#2563EB', x: 45, y: 50 },
  { id: 'sarah', name: 'Sarah', color: '#B45309', x: 70, y: 30 },
];

export const NoteBoard = () => {
  const [cursors, setCursors] = useState(INITIAL_CURSORS);
  const [actionState, setActionState] = useState('idle');

  // Dynamic cursor movement to cover the whole canvas
  useEffect(() => {
    const interval = setInterval(() => {
      setCursors(prev => {
        return prev.map(cursor => {
          // 20% chance to pick a completely new random target on the whole canvas
          // Otherwise, just wander slightly from current position
          const shouldJump = Math.random() > 0.8;
          
          let nextX, nextY;
          
          if (shouldJump) {
            // Pick any point on the canvas
            nextX = Math.random() * 100; // 0% to 100%
            nextY = Math.random() * 100; // 0% to 100%
          } else {
            // Wander more aggressively
            nextX = Math.max(0, Math.min(100, cursor.x + (Math.random() - 0.5) * 25));
            nextY = Math.max(0, Math.min(100, cursor.y + (Math.random() - 0.5) * 25));
          }

          return { ...cursor, x: nextX, y: nextY };
        });
      });

      // Randomly update action state
      const rand = Math.random();
      if (rand > 0.7) setActionState('discussing');
      else if (rand > 0.4) setActionState('editing');
      else setActionState('idle');

    }, 800);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full max-w-full h-[600px] bg-white rounded-xl border border-gray-100 shadow-2xl overflow-hidden font-sans select-none">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 h-10 flex items-center justify-between px-4 border-b border-gray-50 bg-white/80 backdrop-blur-sm z-20">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
          <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
          <div className="w-3 h-3 rounded-full bg-[#28C840]" />
        </div>
        <div className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">
          CANVASSYNC PROJECT ALPHA
        </div>
        <div className="w-12" /> {/* Spacer */}
      </div>

      {/* Board Content */}
      <div className="absolute inset-0 pt-10">
        {INITIAL_NOTES.map((note) => (
          <Motion.div
            key={note.id}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: parseInt(note.id) * 0.2 }}
            style={{
              left: `${note.x}%`,
              top: `${note.y}%`,
              rotate: `${note.rotation}deg`,
            }}
            className={`absolute w-64 p-6 shadow-lg ${note.color} border border-black/5 flex flex-col justify-between min-h-[200px] cursor-grab active:cursor-grabbing`}
          >
            <p className="text-[#422006] text-lg font-medium leading-tight">
              {note.text}
            </p>
            <div className="mt-8 text-[10px] font-bold tracking-widest text-[#422006]/40 uppercase">
              {note.category}
            </div>
          </Motion.div>
        ))}

        {/* Animated Cursors */}
        <AnimatePresence>
          {cursors.map((cursor) => (
            <Motion.div
              key={cursor.id}
              className="absolute z-30 pointer-events-none flex flex-col items-start"
              animate={{
                left: `${cursor.x}%`,
                top: `${cursor.y}%`,
              }}
              transition={{ type: 'spring', damping: 50, stiffness: 50, mass: 1 }}
            >
              <Motion.div 
                style={{ color: cursor.color }}
                animate={{ 
                  scale: actionState !== 'idle' ? [1, 0.9, 1] : 1,
                  rotate: actionState !== 'idle' ? [0, -5, 0] : 0 
                }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                <MousePointer2 size={24} fill="currentColor" className="drop-shadow-sm" />
              </Motion.div>
              
              <div className="flex flex-col items-start ml-4 -mt-1">
                <div 
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm flex items-center gap-1"
                  style={{ backgroundColor: cursor.color }}
                >
                  {cursor.name}
                  {actionState === 'editing' && cursor.id === 'alex' && (
                    <Motion.span 
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"
                    />
                  )}
                </div>
                
                {/* Status Bubble */}
                <AnimatePresence>
                  {actionState !== 'idle' && (
                    <Motion.div
                      initial={{ opacity: 0, y: 5, scale: 0.8 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.8 }}
                      className="mt-1 px-2 py-1 bg-white border border-gray-100 rounded-lg shadow-sm text-[9px] font-medium text-gray-600 whitespace-nowrap"
                    >
                      {actionState === 'editing' && cursor.id === 'alex' ? 'Editing note...' : ''}
                      {actionState === 'discussing' ? 'Discussing...' : ''}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Background Subtle Grid or Texture */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }} 
      />
    </div>
  );
};
