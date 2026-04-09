import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useAuthenticatedApi } from "./useAuthenticatedApi.js";

export const useUserSync = () => {
	const api = useAuthenticatedApi();
	const { isLoaded, isSignedIn, userId } = useAuth();
	const [isSyncing, setIsSyncing] = useState(false);
	const [isSynced, setIsSynced] = useState(false);
	const [syncError, setSyncError] = useState(null);
	const lastSyncedUserId = useRef('');

	useEffect(() => {
		if (!isLoaded) {
			return;
		}

		if (!isSignedIn && import.meta.env.VITE_USE_DEV_AUTH_BYPASS !== 'true') {
			lastSyncedUserId.current = '';
			setIsSynced(false);
			setSyncError(null);
			return;
		}

		const effectiveUserId = userId || import.meta.env.VITE_DEV_CLERK_ID || '';
		if (!effectiveUserId || lastSyncedUserId.current === effectiveUserId) {
			return;
		}

		const syncCurrentUser = async () => {
			setIsSyncing(true);
			setSyncError(null);

			try {
				await api.get('/users/me');
				lastSyncedUserId.current = effectiveUserId;
				setIsSynced(true);
			} catch (error) {
				setSyncError(error?.response?.data?.message || error?.message || 'Failed to sync user');
				setIsSynced(false);
			} finally {
				setIsSyncing(false);
			}
		};

		syncCurrentUser();
	}, [api, isLoaded, isSignedIn, userId]);

	return { isSyncing, isSynced, syncError };
};
