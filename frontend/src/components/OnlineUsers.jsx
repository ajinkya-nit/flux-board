export default function OnlineUsers({ users }) {
  const maxVisible = 4;
  const visibleUsers = users.slice(0, maxVisible);
  const extraCount = users.length - maxVisible;

  return (
    <div className="flex items-center bg-white/80 backdrop-blur-md px-3 py-1 rounded-full shadow-sm pointer-events-auto">
      <div className="flex -space-x-2">
        {visibleUsers.map((user, index) => (
          <img
            key={index}
            src={user.avatar}
            alt={user.name}
            className="w-7 h-7 rounded-full border-2 border-white"
          />
        ))}

        {extraCount > 0 && (
          <div className="w-7 h-7 flex items-center justify-center bg-gray-200 text-xs rounded-full border-2 border-white font-medium">
            +{extraCount}
          </div>
        )}
      </div>

      <span className="ml-2 text-sm text-gray-700 font-medium">
        {users.length} People
      </span>
    </div>
  );
}
