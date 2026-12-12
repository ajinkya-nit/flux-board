import { Hand, MousePointer2, StickyNote, Trash2, Type } from 'lucide-react';
import ToolButton from './ToolButton';

export default function CanvasToolbar({
  hasSelection,
  activeTool,
  setActiveTool,
  selectedColor,
  setSelectedColor,
  selectedFontFamily,
  setSelectedFontFamily,
  applyFontToSelectedStickyNote,
  deleteSelectedStickyNote,
  colors,
  fonts,
}) {
  return (
    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10 flex flex-col items-center gap-3">
      {(activeTool === 'sticky' || hasSelection) && (
        <div className="bg-white px-3 py-2 rounded-xl shadow-lg border border-gray-100 flex gap-2">
          {colors.map((color) => (
            <button
              key={color.name}
              type="button"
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

      {(activeTool === 'text' || (hasSelection && activeTool !== 'sticky')) && (
        <div className="bg-white px-3 py-2 rounded-xl shadow-lg border border-gray-100 flex items-center gap-2">
          {fonts.map((font) => (
            <button
              key={font.name}
              type="button"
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
  );
}
