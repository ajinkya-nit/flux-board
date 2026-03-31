import React from "react";
import { IoMdSettings } from "react-icons/io";
import { FaBell } from "react-icons/fa6";
import { useUser, UserButton } from "@clerk/react";
import { Riple } from "react-loading-indicators";

function Navbar() {
  const { user, isLoaded } = useUser();

  //return to dashboard if user is not logged in
  if (isLoaded && !user) {
    window.location.href = "/";
  }

  return (
    <div className="flex items-center w-full h-12 pr-6 bg-white">
      <div className="w-1/6 flex architects-daughter-regular text-2xl pl-6">
        FluxBoard
      </div>
      <div className="flex-1 mx-3">
        <input
          type="text"
          placeholder="Search canvases..."
          className="w-full px-4 py-1 bg-blue-100 text-blue-900 placeholder-blue-400 rounded-full outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>
      <div className="flex items-center gap-4 ml-4">
        <FaBell size={22} />
        <IoMdSettings size={26} />
        {isLoaded ? (
          user ? (
            <UserButton afterSignOutUrl="/" />
          ) : (
            <a
              href="/"
              className="px-3 py-2 bg-[#476d99] text-white rounded-md manrope-variable hover:bg-[#76a2d1] no-underline"
            >
              Go to Dashboard
            </a>
          )
        ) : (
          <div className="scale-50">
            <Riple color="#193CB8" size="small" text="" textColor="" />
          </div>
        )}
      </div>
    </div>
  );
}

export default Navbar;
