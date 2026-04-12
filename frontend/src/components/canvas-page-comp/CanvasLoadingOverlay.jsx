export default function CanvasLoadingOverlay({ isLoadingCanvas }) {
  if (!isLoadingCanvas) return null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
      <div className="px-4 py-2 rounded-lg bg-white/90 border border-gray-200 shadow text-sm text-gray-700">
        Loading canvas...
      </div>
    </div>
  );
}
