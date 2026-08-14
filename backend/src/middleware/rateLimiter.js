import rateLimit from "express-rate-limit";

// Limits for login attempts (5 per 15 minutes)
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { error: "Too many login attempts from this IP, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
});

// Limits for signup and email verification (3 per hour)
export const signupLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: { error: "Too many accounts created from this IP, please try again after an hour" },
    standardHeaders: true,
    legacyHeaders: false,
});

export const verifyLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: { error: "Too many verification attempts, please try again after an hour" },
    standardHeaders: true,
    legacyHeaders: false,
});

// Limits for Google Auth (10 per hour)
export const googleAuthLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: { error: "Too many Google Auth attempts, please try again after an hour" },
    standardHeaders: true,
    legacyHeaders: false,
});
