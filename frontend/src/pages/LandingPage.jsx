
import { useUser, SignInButton, SignUpButton } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import LandingNavbar from "../components/landing-page-comp/LandingNavbar.jsx";
import { NoteBoard } from "../components/NoteBoard.jsx";
import BentoGrid from "../components/landing-page-comp/BentoGrid.js";
import TechStack from "../components/landing-page-comp/TechStack.js";
import Footer from "../components/landing-page-comp/Footer.tsx";

function LandingPage() {
  const { user, isLoaded } = useUser();
  const navigate = useNavigate();

  const primaryButtonClass =
    "bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white px-6 py-2 rounded-md transition-all duration-300 inter-variable text-[18px] cursor-pointer";
  const secondaryButtonClass =
    "inter-variable px-4 pl-5 py-2 text-[20px] hover:text-blue-700 transition-colors cursor-pointer";

  return (
    <div className="min-h-screen">
      <LandingNavbar />
      <div className="bg-blue-100 flex flex-col items-center gap-0">
        <div className="bg-blue-100 text-center h-[80vh] w-full flex flex-col justify-center items-center">
          <h1 className="text-7xl font-bold">Think outside the box.</h1>
          <h1 className="text-8xl font-bold text-blue-800 mt-2">
            Work on the Canvas.
          </h1>
          <div className="inline-flex items-center gap-4 m-15">
            {isLoaded && user ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className={primaryButtonClass}
                >
                  Start your first board
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className={secondaryButtonClass}
                >
                  View Templates
                </button>
              </>
            ) : (
              <>
                <SignUpButton
                  mode="modal"
                  forceRedirectUrl="/dashboard"
                  signInForceRedirectUrl="/dashboard"
                >
                  <button type="button" className={primaryButtonClass}>
                    Start your first board
                  </button>
                </SignUpButton>
                <SignInButton
                  mode="modal"
                  forceRedirectUrl="/dashboard"
                  signUpForceRedirectUrl="/dashboard"
                >
                  <button type="button" className={secondaryButtonClass}>
                    View Templates
                  </button>
                </SignInButton>
              </>
            )}
          </div>
        </div>
        <div className="w-full max-w-6xl px-6 py-4 md:py-6 overflow-hidden">
          <NoteBoard />
        </div>
        <div className="transform scale-85">
          <BentoGrid />
        </div>
        <div className="w-full">
          <TechStack />
        </div>
        <div className="w-full">
          <Footer />
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
