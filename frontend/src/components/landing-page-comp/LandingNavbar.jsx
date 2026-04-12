import React, { useEffect, useRef } from 'react'
import { useAuth, useUser, SignInButton, SignUpButton, UserButton } from '@clerk/react'
import { BlinkBlur } from "react-loading-indicators"
import logo from "../assets/logofluxboard.svg";

function LandingNavbar() {
  const { user, isLoaded } = useUser()
  const { getToken } = useAuth()
  const hasLoggedTokenRef = useRef(false)

  useEffect(() => {
    const logJwt = async () => {
      if (!isLoaded || !user || hasLoggedTokenRef.current) return
      if (!import.meta.env.DEV) return

      await getToken()
      hasLoggedTokenRef.current = true
    }

    logJwt()
  }, [isLoaded, user, getToken])

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-between w-full h-18 px-4">
        <div className="flex flex-row h-full items-center overflow-hidden">
          <h1 className="text-xl font-semibold">Flux Board</h1>
        </div>
        <div className="scale-75">
          <BlinkBlur color="#193CB8" size="small" text="" textColor=""/>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between w-full h-18 px-4">
      <div className="flex flex-row h-full items-center overflow-hidden">
        <img src={logo} alt="Flux Board Logo" className="h-full object-contain"/>
        </div>
        <div className="flex flex-row items-center gap-3">
          {!user ? (
            <>
              <SignInButton mode="modal">
                <button className="relative group overflow-hidden font-bold px-2 py-1 mx-4 my-1 manrope-variable cursor-pointer">
                    <span className="relative z-10 px-2 py-1 text-[18px] manrope-variable">Log In</span>
                    <span className="absolute left-0 bottom-1 h-0.5 w-full bg-[#0058BC] transform -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out z-0"></span>
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="px-3 py-2 bg-[#0058BC] text-white rounded-md manrope-variable hover:bg-[#004ea0] cursor-pointer">Sign Up Free</button>
              </SignUpButton>
            </>
          ) : (
            <>
              <a href="/dashboard" className="px-3 py-2 bg-[#476d99] text-white rounded-md manrope-variable hover:bg-[#76a2d1] no-underline">Go to Dashboard</a>
              <UserButton afterSignOutUrl="/" />
            </>
          )}
        </div>
    </div>
  )
}

export default LandingNavbar
