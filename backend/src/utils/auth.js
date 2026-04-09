import ApiError from './ApiError.js';

const resolveAuthObject = (req) => {
    if (!req?.auth) {
        return {};
    }

    if (typeof req.auth === 'function') {
        try {
            return req.auth() || {};
        } catch {
            return {};
        }
    }

    return req.auth;
};

export const getAuthContext = (req) => {
    const authObject = resolveAuthObject(req);
    const isDevBypassAllowed =
        process.env.NODE_ENV === 'development' &&
        process.env.ALLOW_DEV_AUTH_BYPASS === 'true';

    const headerUserId = req?.header?.('x-dev-clerk-id') || '';
    const headerClaims = {
        email: req?.header?.('x-dev-email') || '',
        name: req?.header?.('x-dev-name') || '',
        picture: req?.header?.('x-dev-avatar') || ''
    };

    return {
        userId: authObject?.userId || (isDevBypassAllowed ? headerUserId : ''),
        sessionClaims: {
            ...headerClaims,
            ...(authObject?.sessionClaims || {})
        }
    };
};

export const requireClerkId = (req) => {
    const { userId } = getAuthContext(req);

    if (!userId) {
        throw new ApiError(401, 'Unauthorized: missing Clerk token');
    }

    return userId;
};
