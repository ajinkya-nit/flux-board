import React, { useEffect, useState, useCallback } from 'react';
import { useAuthenticatedApi } from '../../hooks/useAuthenticatedApi.js';
import { motion as Motion } from 'motion/react';
import { 
  Users, 
  UserPlus,
  Check,
  X,
  Copy
} from 'lucide-react';
import '../../assets/loadingfluxboard.css';

function Requests() {
  const apiClient = useAuthenticatedApi();
  const [pendingRequests, setPendingRequests] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [requestsLoading, setRequestsLoading] = useState(false);

  const loadRequestsAndProfile = useCallback(async () => {
    setRequestsLoading(true);
    try {
      const [profileRes, requestsRes] = await Promise.all([
        apiClient.get('/users/me'),
        apiClient.get('/boards/collaborator/requests/pending')
      ]);
      setUserProfile(profileRes.data?.data);
      setPendingRequests(requestsRes.data?.data || []);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setRequestsLoading(false);
    }
  }, [apiClient]);

  useEffect(() => {
    loadRequestsAndProfile();
  }, [loadRequestsAndProfile]);

  const handleRequestResponse = async (requestId, accept) => {
    try {
      await apiClient.post(`/boards/collaborator/requests/${requestId}/respond`, { accept });
      setPendingRequests(prev => prev.filter(req => req._id !== requestId));
    } catch (error) {
      console.error('Failed to respond to request:', error);
    }
  };

  const handleCopyId = () => {
    if (userProfile?.collaborationId) {
      navigator.clipboard.writeText(userProfile.collaborationId);
    }
  };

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

  return (
    <div className="p-6 space-y-6 h-full overflow-auto">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Collaboration Requests</h1>
        <p className="text-gray-600">
          Manage your pending collaboration invites.
        </p>
      </div>

      <div className="space-y-6">
        {/* Collaboration ID Card */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 flex items-center justify-between shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Your Collaboration ID</h2>
            <p className="text-sm text-gray-500">Share this ID with others so they can invite you to their boards.</p>
          </div>
          <div className="flex items-center gap-3">
            <code className="bg-gray-100 px-4 py-2 rounded-md text-gray-800 font-mono text-lg font-semibold border border-gray-200">
              {userProfile?.collaborationId || 'Loading...'}
            </code>
            <button 
              onClick={handleCopyId}
              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
              title="Copy ID"
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pending Requests List */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-gray-500" />
            Pending Invites
          </h3>
          
          {requestsLoading ? (
            <div className="py-8 flex justify-center"><div className="loader"></div></div>
          ) : pendingRequests.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200 border-dashed">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No pending requests</p>
              <p className="text-sm text-gray-400 mt-1">When someone invites you to a board, it will appear here.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {pendingRequests.map(request => (
                <Motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={request._id} 
                  className="flex items-center justify-between p-5 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-4">
                    <img 
                      src={request.senderId?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${request.senderId?._id}`} 
                      alt="Avatar" 
                      className="w-12 h-12 rounded-full border border-gray-200 bg-gray-50"
                    />
                    <div>
                      <p className="text-gray-900 font-medium">
                        <span className="font-semibold">{request.senderId?.fullName}</span> invited you to collaborate on
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-0.5">{request.boardId?.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatTime(request.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleRequestResponse(request._id, false)}
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-red-600 rounded-lg font-medium transition-colors text-sm"
                    >
                      <X className="w-4 h-4" />
                      Decline
                    </button>
                    <button 
                      onClick={() => handleRequestResponse(request._id, true)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg font-medium transition-colors text-sm shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      Accept
                    </button>
                  </div>
                </Motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Requests;
