import React, { useEffect, useState, useCallback } from 'react';
import { useAuthenticatedApi } from '../../hooks/useAuthenticatedApi.js';
import { motion as Motion } from 'motion/react';
import { 
  Clock, 
  Plus, 
  Trash2, 
  Edit, 
  Link2, 
  Users, 
  CheckCircle,
  AlertCircle,
  Filter,
  ChevronDown 
} from 'lucide-react';
import '../../assets/loadingfluxboard.css';

// Action type icon and color mapping
const ACTION_CONFIG = {
  'created_board': { icon: Plus, color: 'bg-blue-100 text-blue-700', label: 'Created Board' },
  'added_node': { icon: Plus, color: 'bg-green-100 text-green-700', label: 'Added Note' },
  'deleted_node': { icon: Trash2, color: 'bg-red-100 text-red-700', label: 'Deleted Note' },
  'updated_node': { icon: Edit, color: 'bg-yellow-100 text-yellow-700', label: 'Updated Note' },
  'added_edge': { icon: Link2, color: 'bg-purple-100 text-purple-700', label: 'Added Connection' },
  'deleted_edge': { icon: Trash2, color: 'bg-red-100 text-red-700', label: 'Removed Connection' },
  'invited_collaborator': { icon: Users, color: 'bg-indigo-100 text-indigo-700', label: 'Invited Collaborator' },
  'removed_collaborator': { icon: Users, color: 'bg-red-100 text-red-700', label: 'Removed Collaborator' },
  'archived_board': { icon: Trash2, color: 'bg-red-100 text-red-700', label: 'Archived Board' },
  'restored_board': { icon: CheckCircle, color: 'bg-green-100 text-green-700', label: 'Restored Board' },
  'shared_board': { icon: Link2, color: 'bg-indigo-100 text-indigo-700', label: 'Shared Board' },
};

function Activity() {
  const apiClient = useAuthenticatedApi();
  const [activities, setActivities] = useState([]);
  const [allBoards, setAllBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBoardFilter, setSelectedBoardFilter] = useState('all');
  const [selectedActionFilter, setSelectedActionFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [showBoardFilter, setShowBoardFilter] = useState(false);
  const [showActionFilter, setShowActionFilter] = useState(false);

  // Fetch all user boards
  const loadUserBoards = useCallback(async () => {
    try {
      const response = await apiClient.get('/boards/user/all');
      if (response.data?.data) {
        setAllBoards(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load boards:', error);
    }
  }, [apiClient]);

  // Fetch activities for a specific board
  const loadBoardActiveActivity = useCallback(async (boardId) => {
    try {
      const response = await apiClient.get(`/activity/${boardId}`);
      return response.data?.data || [];
    } catch (error) {
      // Silently handle 404 errors - some boards might not have activities yet
      if (error.response?.status !== 404) {
        console.error(`Failed to load activities for board ${boardId}:`, error.message);
      }
      return [];
    }
  }, [apiClient]);

  // Load all activities
  const loadAllActivities = useCallback(async () => {
    setLoading(true);
    try {
      await loadUserBoards();
      let allActivityList = [];
      
      const response = await apiClient.get('/boards/user/all');
      if (response.data?.data) {
        const boards = response.data.data;
        setAllBoards(boards);
        
        // Fetch activities for each board
        for (const board of boards) {
          const boardActivities = await loadBoardActiveActivity(board._id);
          allActivityList = [...allActivityList, ...boardActivities.map(activity => ({
            ...activity,
            boardName: board.title,
            boardId: board._id
          }))];
        }
      }

      // Sort by date (newest first)
      allActivityList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setActivities(allActivityList);
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  }, [apiClient, loadUserBoards, loadBoardActiveActivity]);

  useEffect(() => {
    loadAllActivities();
  }, [loadAllActivities]);

  // Filter and sort activities
  const filteredActivities = activities
    .filter(activity => {
      if (selectedBoardFilter !== 'all' && activity.boardId !== selectedBoardFilter) {
        return false;
      }
      if (selectedActionFilter !== 'all' && activity.action !== selectedActionFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      } else {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
    });

  // Group activities by date
  const groupedActivities = filteredActivities.reduce((groups, activity) => {
    const date = new Date(activity.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(activity);
    return groups;
  }, {});

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  if (loading) {
    return (
      <div className="p-6 h-full flex items-center justify-center">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 h-full overflow-auto">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Activity Log</h1>
        <p className="text-gray-600">
          {filteredActivities.length} {filteredActivities.length === 1 ? 'activity' : 'activities'} across your workspace
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white p-4 rounded-lg border border-gray-200">
        <div className="relative">
          <button
            onClick={() => setShowBoardFilter(!showBoardFilter)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Board
            <ChevronDown className="w-4 h-4" />
          </button>
          
          {showBoardFilter && (
            <Motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full mt-1 z-10 bg-white border border-gray-200 rounded-lg shadow-lg p-2 min-w-[200px]"
            >
              <button
                onClick={() => {
                  setSelectedBoardFilter('all');
                  setShowBoardFilter(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
              >
                All Boards
              </button>
              {allBoards.map(board => (
                <button
                  key={board._id}
                  onClick={() => {
                    setSelectedBoardFilter(board._id);
                    setShowBoardFilter(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded text-sm ${
                    selectedBoardFilter === board._id
                      ? 'bg-blue-100 text-blue-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {board.title}
                </button>
              ))}
            </Motion.div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setShowActionFilter(!showActionFilter)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Action
            <ChevronDown className="w-4 h-4" />
          </button>
          
          {showActionFilter && (
            <Motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full mt-1 z-10 bg-white border border-gray-200 rounded-lg shadow-lg p-2 min-w-[220px]"
            >
              <button
                onClick={() => {
                  setSelectedActionFilter('all');
                  setShowActionFilter(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
              >
                All Actions
              </button>
              {Object.entries(ACTION_CONFIG).map(([actionKey, config]) => (
                <button
                  key={actionKey}
                  onClick={() => {
                    setSelectedActionFilter(actionKey);
                    setShowActionFilter(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded text-sm flex items-center gap-2 ${
                    selectedActionFilter === actionKey
                      ? 'bg-blue-100 text-blue-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {config.label}
                </button>
              ))}
            </Motion.div>
          )}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 cursor-pointer transition-colors"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Activities */}
      <div className="space-y-6">
        {filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No activities found</p>
          </div>
        ) : (
          Object.entries(groupedActivities).map(([date, dayActivities]) => (
            <div key={date} className="space-y-3">
              {/* Date Header */}
              <div className="flex items-center gap-3 sticky top-0 bg-white/95 backdrop-blur py-2">
                <div className="h-px flex-1 bg-gray-200"></div>
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider px-3">
                  {date}
                </span>
                <div className="h-px flex-1 bg-gray-200"></div>
              </div>

              {/* Activity items */}
              <div className="space-y-2">
                {dayActivities.map((activity) => {
                  const config = ACTION_CONFIG[activity.action] || {
                    icon: Clock,
                    color: 'bg-gray-100 text-gray-700',
                    label: activity.action
                  };
                  const Icon = config.icon;

                  return (
                    <Motion.div
                      key={activity._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex gap-4 p-4 bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all"
                    >
                      {/* Icon */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${config.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-gray-900">
                                {activity.fullName}
                              </span>
                              <span className="text-gray-600">
                                {config.label.toLowerCase()}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <span className="font-medium text-gray-700 truncate">
                                {activity.boardName}
                              </span>
                              <span>•</span>
                              <span className="text-xs">{formatTime(activity.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Time Badge */}
                      <div className="text-right flex-shrink-0">
                        <span className="text-xs text-gray-500 font-medium">
                          {new Date(activity.createdAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    </Motion.div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Activity;
