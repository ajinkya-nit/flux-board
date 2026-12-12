import { BsFillGrid1X2Fill } from "react-icons/bs";

function BrowseTemplateCard({ onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition cursor-pointer flex-1 min-w-0 relative flex flex-col text-left disabled:opacity-60 disabled:cursor-not-allowed"
      style={{flex: '0 1 calc(33.333% - 11px)'}}
    >
      {/* Icon Section - matches image height in CardView */}
      <div className="relative w-full h-32 flex items-center justify-center bg-gray-50 rounded-lg mb-3">
        <div className="w-14 h-14 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm">
          <BsFillGrid1X2Fill size={20} className="text-gray-700" />
        </div>
      </div>

      {/* Text Section - matches CardView metadata */}
      <div className="w-full text-center">
        <h3 className="text-sm font-semibold text-gray-900">
          Browse Templates
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          Start from a pre-made board
        </p>
      </div>
    </button>
  )
}

export default BrowseTemplateCard
