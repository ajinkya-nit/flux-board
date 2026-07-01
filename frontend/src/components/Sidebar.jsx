
import { NavLink, useLocation } from 'react-router-dom'
import { LuLayoutDashboard, LuUsers } from "react-icons/lu";

function Sidebar() {
  const base = "flex items-center gap-3 px-4 py-2 rounded-md transition-colors w-full"
  const location = useLocation();
  const isWorkspaceActive = location.pathname === "/dashboard" || location.pathname === "/dashboard/workspace";
  
  return (
    <div className="w-1/6 flex flex-col items-center pl-3 pr-6 py-4 bg-gray-100 overflow-y-auto gap-2 border-t border-r border-gray-200 shadow">
      <NavLink
        to="/dashboard"
        className={
          `${base} ${
            isWorkspaceActive
              ? "bg-blue-500 text-white shadow-sm"
              : "text-gray-500 hover:bg-gray-200"
          }`
        }
      >
        <LuLayoutDashboard size={18} />
        Workspace
      </NavLink>
      <NavLink
        to="/dashboard/activity"
        className={({ isActive }) =>
          `${base} ${
            isActive
              ? "bg-blue-500 text-white shadow-sm"
              : "text-gray-500 hover:bg-gray-200"
          }`
        }
      >
        <LuLayoutDashboard size={18} />
        Activity
      </NavLink>
      <NavLink
        to="/dashboard/requests"
        className={({ isActive }) =>
          `${base} ${
            isActive
              ? "bg-blue-500 text-white shadow-sm"
              : "text-gray-500 hover:bg-gray-200"
          }`
        }
      >
        <LuUsers size={18} />
        Requests
      </NavLink>
    </div>
  )
}

export default Sidebar
