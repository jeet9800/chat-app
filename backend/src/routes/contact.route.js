import express from "express";
import { protectRoute, requireVerification } from "../middleware/auth.middleware.js";
import { getContacts, searchUserByEmail, addContact } from "../controllers/contact.controller.js";

const router = express.Router();

router.get("/", protectRoute, requireVerification, getContacts);
router.post("/search", protectRoute, requireVerification, searchUserByEmail);
router.post("/add", protectRoute, requireVerification, addContact);

export default router;
