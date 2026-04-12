import { useEffect } from "react";
import { useAuth } from "@clerk/react";
import { apiClient } from "../lib/axios.js";

export const useAuthenticatedApi = () => {
    const { getToken } = useAuth();

    useEffect(() => {
        const requestInterceptor = apiClient.interceptors.request.use(
            async (config) => {
                const token = await getToken();
                if (token) {
                    config.headers['Authorization'] = `Bearer ${token}`;
                } else if (
                    import.meta.env.DEV &&
                    import.meta.env.VITE_USE_DEV_AUTH_BYPASS === 'true' &&
                    import.meta.env.VITE_DEV_CLERK_ID
                ) {
                    config.headers['x-dev-clerk-id'] = import.meta.env.VITE_DEV_CLERK_ID;

                    if (import.meta.env.VITE_DEV_AUTH_SHARED_SECRET) {
                        config.headers['x-dev-auth-secret'] = import.meta.env.VITE_DEV_AUTH_SHARED_SECRET;
                    }

                    if (import.meta.env.VITE_DEV_EMAIL) {
                        config.headers['x-dev-email'] = import.meta.env.VITE_DEV_EMAIL;
                    }
                    if (import.meta.env.VITE_DEV_NAME) {
                        config.headers['x-dev-name'] = import.meta.env.VITE_DEV_NAME;
                    }
                    if (import.meta.env.VITE_DEV_AVATAR) {
                        config.headers['x-dev-avatar'] = import.meta.env.VITE_DEV_AVATAR;
                    }
                }

                return config;
            },
            (error) => {
                return Promise.reject(error);
            }
        );

        return () => {
            apiClient.interceptors.request.eject(requestInterceptor);
        };
    }, [getToken]);
    return apiClient;
}


//* An "interceptor" literally intercepts your API request right before it leaves the browser. Because Clerk tokens 
//* expire frequently for security, we can't just grab the token once on login. This hook ensures that every single time
//*  you make an API call, it fetches the absolute newest token and slaps it onto the Authorization header.