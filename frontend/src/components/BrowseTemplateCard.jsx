import React from 'react'
import { BsFillGrid1X2Fill } from "react-icons/bs";

function BrowseTemplateCard() {
  return (
    <div className="flex flex-col items-center justify-center text-center 
                    border-2 border-dashed border-gray-300 
                    rounded-2xl flex-1 min-w-0
                    hover:bg-gray-50 transition cursor-pointer" style={{flex: '0 1 calc(33.333% - 11px)'}}>

      {/* Icon Circle */}
      <div className="w-14 h-14 flex items-center justify-center 
                      rounded-full bg-white border shadow-sm mb-4">
        <BsFillGrid1X2Fill size={20} className="text-gray-700" />
      </div>

      {/* Title */}
      <h3 className="text-sm font-semibold text-gray-900">
        Browse Templates
      </h3>

      {/* Subtitle */}
      <p className="text-xs text-gray-500 mt-1">
        Start from a pre-made canvas
      </p>

    </div>
  )
}

export default BrowseTemplateCard
