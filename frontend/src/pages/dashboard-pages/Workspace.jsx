import React, { useCallback, useEffect, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";
import { TiPlus } from "react-icons/ti";
import { useNavigate } from "react-router-dom";
import CardView from "../../components/CardView.jsx";
import BrowseTemplateCard from "../../components/BrowseTemplateCard.jsx";
import { useAuthenticatedApi } from "../../hooks/useAuthenticatedApi.js";
import "../../assets/loadingfluxboard.css";

function Workspace() {
  const navigate = useNavigate();
  const apiClient = useAuthenticatedApi();
  const [isCreating, setIsCreating] = useState(false);
  const [boards, setBoards] = useState([]);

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

  const [boardLoading, setBoardLoading] = useState(true);
  const [sortBy, setSortBy] = useState("recently-edited");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const loadAllBoards = useCallback(async () => {
    try {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      const response = await apiClient.get("/boards/user/all");
      if (response.data && response.data.data) {
        setBoards(response.data.data);
        console.log("User's boards:", response.data.data);
      }
    } catch (error) {
      console.error("Failed to load boards:", error);
    } finally {
      setBoardLoading(false);
    }
  }, [apiClient]);

  const handleDeleteBoard = async (boardId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this board? This action cannot be undone.",
      )
    ) {
      return;
    }

    try {
      await apiClient.delete(`/boards/${boardId}`);
      console.log("✅ Board deleted successfully");
      setBoards((prevBoards) =>
        prevBoards.filter((board) => board._id !== boardId),
      );
    } catch (error) {
      console.error("Failed to delete board:", error);
      alert("Failed to delete board. Please try again.");
    }
  };

  const getSortedBoards = () => {

    const boardsCopy = [...boards];
    console.log("board copy",boardsCopy)
    switch (sortBy) {
      case "recently-edited":
        return boardsCopy.sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );
      case "oldest-edited":
        return boardsCopy.sort(
          (a, b) => new Date(a.updatedAt) - new Date(b.updatedAt)
        );
      case "name-asc":
        return boardsCopy.sort((a, b) => a.title.localeCompare(b.title));
      case "name-desc":
        return boardsCopy.sort((a, b) => b.title.localeCompare(a.title));
      default:
        return boardsCopy;
    }
  };

  const getSortLabel = () => {
    switch (sortBy) {
      case "recently-edited":
        return "Recently Edited";
      case "oldest-edited":
        return "Oldest Edited";
      case "name-asc":
        return "Name (A-Z)";
      case "name-desc":
        return "Name (Z-A)";
      default:
        return "Recently Edited";
    }
  };

  useEffect(() => {
    loadAllBoards();
  }, [loadAllBoards]);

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
        <div className="flex gap-3 relative">
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            className="flex items-center gap-2 px-3 py-1.5 border rounded-lg bg-white text-sm text-gray-600 shadow-sm cursor-pointer hover:bg-gray-50 transition"
          >
            <span className="text-gray-500">Sort by:</span>
            <span className="font-medium text-gray-800">{getSortLabel()}</span>
            <MdKeyboardArrowDown size={16} />
          </button>
          {showSortMenu && (
            <div className="absolute top-full right-0 mt-2 bg-white border rounded-lg shadow-lg z-10 min-w-48">
              <button
                onClick={() => {
                  setSortBy("recently-edited");
                  setShowSortMenu(false);
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm rounded-t-lg hover:rounded-t-lg"
              >
                Recently Edited
              </button>
              <button
                onClick={() => {
                  setSortBy("oldest-edited");
                  setShowSortMenu(false);
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
              >
                Oldest Edited
              </button>
              <button
                onClick={() => {
                  setSortBy("name-asc");
                  setShowSortMenu(false);
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
              >
                Name (A-Z)
              </button>
              <button
                onClick={() => {
                  setSortBy("name-desc");
                  setShowSortMenu(false);
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm rounded-b-lg hover:rounded-b-lg"
              >
                Name (Z-A)
              </button>
            </div>
          )}
        </div>
      </div>
      {boardLoading ? (
        <div className="flex items-center justify-center h-100">
          <div className="loader"></div>
        </div>
      ) : (
        <div className="flex gap-4 mx-4 flex-wrap h-full">
          {getSortedBoards().map((board) => (
            <CardView
              key={board._id}
              board={board}
              onOpen={() => navigate(`/dashboard/canvas/${board._id}`)}
              onDelete={handleDeleteBoard}
              title={board.title}
              updated={`Last edited ${new Date(board.updatedAt).toLocaleString()}`}
              owner={board.owner.name}
            />
          ))}
          <BrowseTemplateCard />
        </div>
      )}
    </div>
  );
}

export default Workspace;
