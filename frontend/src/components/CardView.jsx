import React, { useState } from "react";
import { Trash2 } from "lucide-react";

function CardView({ onOpen, title, updated, owner, board, onDelete }) {
    const [isHovered, setIsHovered] = useState(false);
    const thumbnail = board?.thumbnail || "https://images.pexels.com/photos/36552433/pexels-photo-36552433.jpeg";
    const boardTitle = title || board?.title || "Untitled Canvas";
    const lastUpdated = updated || (board?.updatedAt ? new Date(board.updatedAt).toLocaleDateString() : "Just now");
    const boardOwner = owner || board?.owner?.fullName || "You";

    const handleDelete = (e) => {
      e.stopPropagation();
      if (onDelete) {
        onDelete(board?._id || board?.id);
      }
    };

  return (
    <div
      className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition cursor-pointer flex-1 min-w-0 relative"
      style={{flex: '0 1 calc(33.333% - 11px)'}}
      onClick={onOpen}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isHovered && (
        <button
          onClick={handleDelete}
          className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all z-10 shadow-md"
          title="Delete board"
        >
          <Trash2 size={16} />
        </button>
      )}

      <div className="relative">
        <img
          src={thumbnail}
          alt={boardTitle}
          className="w-full h-32 object-cover rounded-lg"
        />
      </div>

      <div className="mt-3">
        {/* Title + menu */}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900">{boardTitle}</h3>
        </div>
        <div className="flex justify-between">
        <p className="text-xs text-gray-500 mt-1">{lastUpdated}</p>
        <h3 className="text-xs font-semibold text-black mt-1">{boardOwner}</h3>
        </div>
      </div>
    </div>
  );
}

export default CardView;
