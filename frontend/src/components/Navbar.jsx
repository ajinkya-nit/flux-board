import { useEffect } from "react";
import { Link } from "react-router-dom";
import { IoMdSettings } from "react-icons/io";
import { FaBell } from "react-icons/fa6";
import { useUser, UserButton } from "@clerk/react";
import { Riple } from "react-loading-indicators";
import logo from "../assets/logofluxboard.svg";

function Navbar() {
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (isLoaded && !user) {
      window.location.href = "/";
    }
  }, [isLoaded, user]);

  return (
    <div className="flex items-center w-full h-12 pr-6 bg-white">
      <div className="w-1/6 flex justify-center">
        <img src={logo} alt="FluxBoard Logo" className="h-20" />
      </div>
      <div className="flex-1 mx-3">
        <input
          type="text"
          placeholder="Search boards..."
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
            <Link
              to="/"
              className="px-3 py-2 bg-[#476d99] text-white rounded-md manrope-variable hover:bg-[#76a2d1] no-underline"
            >
              Back to Home
            </Link>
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
