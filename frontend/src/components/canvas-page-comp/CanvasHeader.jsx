import { UserButton } from '@clerk/react';
import { PiNotePencil, PiDownloadSimpleBold } from 'react-icons/pi';
import OnlineUsers from '../OnlineUsers';
import CanvasInviteMenu from './CanvasInviteMenu';

export default function CanvasHeader({
  inviteMenuProps,
  titleInput,
  setTitleInput,
  canvasTitle,
  onSaveTitle,
  isSavingTitle,
  onlineUsers,
  exporting,
  onExportImage,
}) {
  return (
    <div className="absolute top-0 left-0 w-full p-4 flex justify-between z-10 pointer-events-none">
      <div className="flex items-center gap-3 pointer-events-auto">
        <CanvasInviteMenu {...inviteMenuProps} />

        <div
          className="flex items-center bg-white/95 backdrop-blur-lg rounded-lg shadow-sm border border-gray-200/80 px-3 gap-2 py-2 hover:shadow-md hover:bg-white transition-all duration-200"
          style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}
        >
          <button
            type="button"
            onClick={onSaveTitle}
            disabled={isSavingTitle}
            className="text-gray-600 hover:text-gray-800 disabled:opacity-50 cursor-pointer"
            title="Save title"
          >
            <PiNotePencil size={18} />
          </button>
          <input
            type="text"
            value={titleInput}
            onChange={(event) => setTitleInput(event.target.value)}
            onBlur={() => setTitleInput(canvasTitle)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSaveTitle();
              }
            }}
            className="text-sm font-semibold text-gray-900 bg-transparent outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 pointer-events-auto">
        <button
          type="button"
          disabled={exporting}
          onClick={onExportImage}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/95 backdrop-blur-lg border border-gray-200/80 shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-200"
        >
          <PiDownloadSimpleBold size={16} />
          {exporting ? 'Exporting...' : 'Export PNG'}
        </button>
        <OnlineUsers users={onlineUsers} />
        <UserButton afterSignOutUrl="/" />
      </div>
    </div>
  );
}
