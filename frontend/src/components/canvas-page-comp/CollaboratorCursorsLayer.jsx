import { MousePointer2 } from 'lucide-react';

export default function CollaboratorCursorsLayer({ collaboratorCursors, getScreenCursorPosition }) {
  return (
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
  );
}
