import React from "react";
import { MdKeyboardArrowDown } from "react-icons/md";
import { TiPlus } from "react-icons/ti";
import { CiGrid41 } from "react-icons/ci";
import { CiBoxList } from "react-icons/ci";
import { useNavigate } from "react-router-dom";
import CardView from "../../components/CardView.jsx";
import BrowseTemplateCard from "../../components/BrowseTemplateCard.jsx";

function Workspace() {
  const navigate = useNavigate();
  return (
    <div className="p-6 border-t border-gray-200 shadow h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-5xl font-bold">Your Canvases</h1>
          <p className="text-gray-500 w-2/3 mt-2">
            Design, ideate, and collaborate in your infinite spatial workspace.
          </p>
        </div>
        <button
          className="bg-black text-white px-4 py-2 rounded mt-4 hover:bg-gray-900 mr-4 flex items-center gap-2 cursor-pointer"
          onClick={() => navigate("/dashboard/canvas/new")}
        >
          <TiPlus size={22} />
          New Canvas
        </button>
      </div>
      <div className="flex justify-end gap-3 mx-4 mt-4 mb-5">
        <div className="flex gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 border rounded-lg bg-white text-sm text-gray-600 shadow-sm cursor-pointer hover:bg-gray-50 transition">
            <span className="text-gray-500">Sort by:</span>
            <span className="font-medium text-gray-800">Recently Edited</span>
            <MdKeyboardArrowDown size={16} />
          </div>
          <div className="flex items-center border rounded-lg overflow-hidden shadow-sm">
            <button className="p-2 bg-gray-100">
              <CiGrid41 size={16} />
            </button>
            <button className="p-2 hover:bg-gray-100 transition">
              <CiBoxList size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="flex gap-4 mx-4 flex-wrap">
        <CardView onOpen={() => navigate("/dashboard/canvas/project-alpha")} />
        <CardView onOpen={() => navigate("/dashboard/canvas/design-board")} />
        <CardView onOpen={() => navigate("/dashboard/canvas/sprint-plan")} />
        <CardView onOpen={() => navigate("/dashboard/canvas/user-flow")} />
        <CardView onOpen={() => navigate("/dashboard/canvas/brainstorm")} />
        <BrowseTemplateCard />
      </div>
    </div>
  );
}

export default Workspace;
