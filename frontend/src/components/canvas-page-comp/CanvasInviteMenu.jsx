import { Copy, UserPlus, X } from 'lucide-react';

export default function CanvasInviteMenu({
  inviteMenuRef,
  isInviteMenuOpen,
  setIsInviteMenuOpen,
  myCollaborationId,
  onCopyMyCollaborationId,
  inviteInput,
  setInviteInput,
  onInviteCollaborator,
  inviteStatus,
  inviteRole,
  setInviteRole,
}) {
  return (
    <div className="relative" ref={inviteMenuRef}>
      <button
        type="button"
        onClick={() => setIsInviteMenuOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/95 backdrop-blur-lg border border-gray-200/80 shadow-sm text-sm font-medium text-gray-700 hover:bg-white transition-all duration-200"
      >
        <UserPlus size={16} />
        Invite
      </button>

      {isInviteMenuOpen && (
        <div className="absolute top-12 left-0 w-80 rounded-xl border border-gray-200 bg-white shadow-xl p-3 z-30">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Invite Collaborator</h3>
            <button
              type="button"
              onClick={() => setIsInviteMenuOpen(false)}
              className="p-1 rounded hover:bg-gray-100 text-gray-500"
            >
              <X size={14} />
            </button>
          </div>

          <p className="text-xs text-gray-600 mt-2">
            Share your collaboration ID, or enter someone else's collaboration ID below.
          </p>

          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 text-xs px-2 py-1.5 rounded border border-gray-200 bg-gray-50 text-gray-700 truncate">
              {myCollaborationId || 'Loading collaboration ID...'}
            </div>
            <button
              type="button"
              disabled={!myCollaborationId}
              onClick={onCopyMyCollaborationId}
              className="p-2 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              title="Copy your collaboration ID"
            >
              <Copy size={14} />
            </button>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-medium text-gray-700 mb-1">Collaborator ID</label>
            <input
              type="text"
              value={inviteInput}
              onChange={(event) => setInviteInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  onInviteCollaborator();
                }
              }}
              placeholder="Paste collaboration ID or user ID"
              className="w-full px-2.5 py-2 rounded border border-gray-300 text-sm text-gray-800 outline-none focus:border-blue-400"
            />
          </div>

          <div className="mt-3">
            <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-gray-300 text-sm text-gray-800 outline-none focus:border-blue-400"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onInviteCollaborator}
            className="mt-3 w-full py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Add To Board
          </button>

          {!!inviteStatus && <p className="mt-2 text-xs text-gray-600">{inviteStatus}</p>}
        </div>
      )}
    </div>
  );
}
