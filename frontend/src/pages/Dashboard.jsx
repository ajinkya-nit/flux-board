import React from 'react'
import Navbar from '../components/Navbar.jsx'
import Sidebar from '../components/Sidebar.jsx'
import { Outlet } from 'react-router-dom'

function Dashboard() {
  return (
    <div className="h-screen overflow-hidden flex flex-col">
      <Navbar/>
      <div className="flex flex-1 overflow-hidden">
        <Sidebar/>
        <div className="flex-1 overflow-auto h-full">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default Dashboard
