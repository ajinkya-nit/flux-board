import { use, useEffect } from "react";
import {useAuth} from "@clerk/react"
import {apiClient} from "../lib/axios.js"

export const useAuthenticatedApi = () => {
    const {getToken} = useAuth()

    useEffect(() => {
        const requestInterceptor = apiClient.interceptors.request.use(
            async (config) => {
                const token = await getToken();
                if (token) {
                    config.headers['Authorization'] = `Bearer ${token}`;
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