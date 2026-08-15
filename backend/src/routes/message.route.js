import express from "express";
import { protectRoute, requireVerification } from "../middleware/auth.middleware.js";
import { 
    getMessages, 
    getConversations, 
    sendMessage, 
    startDirectConversation, 
    markConversationAsRead,
    createGroup,
    addGroupMember,
    leaveGroup,
    updateGroup,
    reactToMessage,
    editMessage,
    deleteMessage,
    pinMessage
} from "../controllers/message.controller.js";

const router = express.Router();

router.get("/conversations", protectRoute, requireVerification, getConversations);
router.get("/:id", protectRoute, requireVerification, getMessages);

router.post("/send/:id", protectRoute, requireVerification, sendMessage);
router.post("/start-direct/:contactId", protectRoute, requireVerification, startDirectConversation);
router.post("/mark-read/:id", protectRoute, requireVerification, markConversationAsRead);
router.post("/:id/react", protectRoute, requireVerification, reactToMessage);
router.put("/:id/edit", protectRoute, requireVerification, editMessage);
router.delete("/:id/delete", protectRoute, requireVerification, deleteMessage);
router.post("/:id/pin", protectRoute, requireVerification, pinMessage);

router.post("/group/create", protectRoute, requireVerification, createGroup);
router.post("/group/:id/add", protectRoute, requireVerification, addGroupMember);
router.post("/group/:id/leave", protectRoute, requireVerification, leaveGroup);
router.put("/group/:id/update", protectRoute, requireVerification, updateGroup);

export default router;
