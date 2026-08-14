import express from "express";
import { signup, login, logout, updateProfile, checkAuth, verifyEmail, googleAuth } from "../controllers/auth.controller.js";
import { protectRoute, requireVerification } from "../middleware/auth.middleware.js";
import { loginLimiter, signupLimiter, verifyLimiter, googleAuthLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();
router.post("/signup", signupLimiter, signup);
router.post("/login", loginLimiter, login);
router.post("/google", googleAuthLimiter, googleAuth);
router.post("/logout",logout);
router.post("/verify-email", protectRoute, verifyLimiter, verifyEmail);

router.put("/update-profile", protectRoute, requireVerification, updateProfile);
router.get("/check", protectRoute, checkAuth);

export default router;