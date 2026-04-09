import React, { useEffect, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";
import { TiPlus } from "react-icons/ti";
import { CiGrid41 } from "react-icons/ci";
import { CiBoxList } from "react-icons/ci";
import { useNavigate } from "react-router-dom";
import CardView from "../../components/CardView.jsx";
import BrowseTemplateCard from "../../components/BrowseTemplateCard.jsx";
import { Hand } from "lucide-react";
import { useAuthenticatedApi } from "../../hooks/useAuthenticatedApi.js";


function Workspace() {
  const navigate = useNavigate();
  const apiClient = useAuthenticatedApi();
  const [isCreating, setIsCreating] = useState(false);
  const [boards, setBoards] = useState([]);
  const [isLoadingBoards, setIsLoadingBoards] = useState(false);

  const handleNewCanvas = async (title = "Untitled Canvas") => {
    setIsCreating(true);
    try {
      const response = await apiClient.post("/boards", { title });
      if (response.data && response.data.data) {
        const newBoardId = response.data.data._id;
        navigate(`/dashboard/canvas/${newBoardId}`);
      }
    } catch (error) {
      console.error("Failed to create canvas:", error);
      alert("Failed to create canvas. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateNewCanvas = () => {
    handleNewCanvas("Untitled Canvas");
  };

  const loadAllBoards = async () => {
    setIsLoadingBoards(true);
    try {
      const response = await apiClient.get("/boards/user/all");
      if (response.data && response.data.data) {
        setBoards(response.data.data);
        console.log("User's boards:", response.data.data);
      }
    } catch (error) {
      console.error("Failed to load boards:", error);
    } finally {
      setIsLoadingBoards(false);
    }
  };

  useEffect(() => {
    loadAllBoards();
  }, [apiClient])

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
          className="bg-black text-white px-4 py-2 rounded mt-4 hover:bg-gray-900 mr-4 flex items-center gap-2 cursor-pointer disabled:bg-gray-600 disabled:cursor-not-allowed"
          onClick={() => handleCreateNewCanvas()}
          disabled={isCreating}
        >
          <TiPlus size={22} />
          {isCreating ? "Creating..." : "New Canvas"}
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
        {boards.map((board) => (
          <CardView 
            key={board._id} 
            board={board}
            onOpen={() => navigate(`/dashboard/canvas/${board._id}`)}
            title = {board.title}
            updated = {`Last edited ${new Date(board.updatedAt).toLocaleString()}`}
            owner = {board.owner.name}
          />
        ))}
        <BrowseTemplateCard />
      </div>
    </div>
  );
}

export default Workspace;
