import React from "react";

function CardView({ onOpen }) {
    const image = "https://images.pexels.com/photos/36552433/pexels-photo-36552433.jpeg";
    const title = "Project Alpha";
    const updated = "Last edited 2 hours ago";
    const owner = "Ajinkya"
  return (
    <div
      className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition cursor-pointer flex-1 min-w-0"
      style={{flex: '0 1 calc(33.333% - 11px)'}}
      onClick={onOpen}
    >

      <div className="relative">
        <img
          src={image}
          alt={title}
          className="w-full h-32 object-cover rounded-lg"
        />
      </div>

      <div className="mt-3">
        {/* Title + menu */}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900">{title}</h3>
        </div>
        <div className="flex justify-between">
        <p className="text-xs text-gray-500 mt-1">{updated}</p>
        <h3 className="text-xs font-semibold text-black mt-1">{owner}</h3>
        </div>
      </div>
    </div>
  );
}

export default CardView;
