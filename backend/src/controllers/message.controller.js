import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import ConversationParticipant from "../models/conversationParticipant.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";
import mongoose from "mongoose";

export const getConversations = async (req, res) => {
    try {
        const myId = req.user._id;

        const myParticipants = await ConversationParticipant.find({ userId: myId }).populate("conversationId");
        
        const conversationIds = myParticipants.map(p => p.conversationId._id);

        const allParticipants = await ConversationParticipant.find({
            conversationId: { $in: conversationIds }
        }).populate("userId", "-password");

        const conversationsData = myParticipants.map(myP => {
            const conv = myP.conversationId;
            const otherParticipants = allParticipants
                .filter(p => p.conversationId.toString() === conv._id.toString() && p.userId._id.toString() !== myId.toString())
                .map(p => p.userId);

            return {
                _id: conv._id,
                isGroup: conv.isGroup,
                groupName: conv.groupName,
                groupImage: conv.groupImage,
                adminId: conv.adminId,
                lastMessageAt: conv.lastMessageAt,
                participants: otherParticipants, // for a 1on1 this is a single user array
                unreadCount: myP.unreadCount,
                isPinned: myP.isPinned,
                contactAlias: myP.contactAlias,
            };
        });

        // Sort by pinned first, then most recently active
        conversationsData.sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return b.lastMessageAt - a.lastMessageAt;
        });
        const limitedConversations = conversationsData.slice(0, 50);

        res.status(200).json(limitedConversations);
    } catch (error) {
        console.error("Error in getConversations: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getMessages = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const myId = req.user._id;

        // Verify user is in this conversation
        const isParticipant = await ConversationParticipant.findOne({ conversationId, userId: myId });
        if (!isParticipant) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Limit to latest 50 messages, then reverse so they are chronological
        let messages = await Message.find({ conversationId }).sort({ createdAt: -1 }).limit(50);
        messages = messages.reverse();

        res.status(200).json(messages);
    } catch (error) {
        console.error("Error in getMessages: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const sendMessage = async (req, res) => {
    try {
        const { text, image } = req.body;
        const { id: conversationId } = req.params;
        const senderId = req.user._id;

        // Verify user is in this conversation
        const isParticipant = await ConversationParticipant.findOne({ conversationId, userId: senderId });
        if (!isParticipant) {
            return res.status(403).json({ error: "Access denied" });
        }

        let imageUrl;
        if (image) {
            const uploadResponse = await cloudinary.uploader.upload(image);
            imageUrl = uploadResponse.secure_url;
        }

        const newMessage = new Message({
            conversationId,
            senderId,
            text,
            image: imageUrl,
        });

        await newMessage.save();

        // Update conversation lastMessageAt
        await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });

        // Increment unreadCount for receivers
        await ConversationParticipant.updateMany(
            { conversationId, userId: { $ne: senderId } },
            { $inc: { unreadCount: 1 } }
        );

        // Get all participants to emit socket event
        const participants = await ConversationParticipant.find({ conversationId });
        
        participants.forEach(p => {
            if (p.userId.toString() !== senderId.toString()) {
                const receiverSocketId = getReceiverSocketId(p.userId.toString());
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit("newMessage", newMessage);
                }
            }
        });

        res.status(201).json(newMessage);
    } catch (error) {
        console.error("Error in sendMessage: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const startDirectConversation = async (req, res) => {
    try {
        const { contactId } = req.params;
        const myId = req.user._id;

        if (contactId === myId.toString()) {
            return res.status(400).json({ error: "Cannot start conversation with yourself" });
        }

        // Find existing 1on1 conversation
        // We find all conversations where myId is a participant
        const myConvs = await ConversationParticipant.find({ userId: myId }).select("conversationId");
        const myConvIds = myConvs.map(c => c.conversationId);

        // Then we find all conversations where contactId is a participant AND conversationId is in myConvIds
        const existingSharedConvParts = await ConversationParticipant.find({
            userId: contactId,
            conversationId: { $in: myConvIds }
        });

        let targetConvId = null;

        for (const shared of existingSharedConvParts) {
            const conv = await Conversation.findById(shared.conversationId);
            if (conv && !conv.isGroup) {
                targetConvId = conv._id;
                break;
            }
        }

        if (targetConvId) {
            return res.status(200).json({ conversationId: targetConvId });
        }

        // Create new
        const newConv = new Conversation({ isGroup: false });
        await newConv.save();

        await ConversationParticipant.create([
            { conversationId: newConv._id, userId: myId },
            { conversationId: newConv._id, userId: contactId }
        ]);

        res.status(201).json({ conversationId: newConv._id });
    } catch (error) {
        console.error("Error in startDirectConversation: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const markConversationAsRead = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const myId = req.user._id;

        // Reset unread count
        await ConversationParticipant.updateOne(
            { conversationId, userId: myId },
            { $set: { unreadCount: 0 } }
        );

        // Mark messages as read where sender is NOT me and I haven't read them
        const result = await Message.updateMany(
            { 
                conversationId, 
                senderId: { $ne: myId },
                readBy: { $ne: myId }
            },
            { $push: { readBy: myId } }
        );

        // Notify other participants that messages were read
        if (result.modifiedCount > 0) {
            const participants = await ConversationParticipant.find({ conversationId });
            participants.forEach(p => {
                if (p.userId.toString() !== myId.toString()) {
                    const receiverSocketId = getReceiverSocketId(p.userId.toString());
                    if (receiverSocketId) {
                        io.to(receiverSocketId).emit("messagesRead", { conversationId, readByUserId: myId });
                    }
                }
            });
        }

        res.status(200).json({ message: "Messages marked as read" });
    } catch (error) {
        console.error("Error in markConversationAsRead: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createGroup = async (req, res) => {
    try {
        const { groupName, memberIds } = req.body;
        const myId = req.user._id;
        if (!groupName || !memberIds || memberIds.length === 0) {
            return res.status(400).json({ error: "Group name and at least one member required" });
        }
        
        const newConv = new Conversation({
            isGroup: true,
            groupName,
            adminId: myId
        });
        await newConv.save();
        
        const participants = memberIds.map(id => ({ conversationId: newConv._id, userId: id }));
        participants.push({ conversationId: newConv._id, userId: myId });
        await ConversationParticipant.insertMany(participants);
        
        res.status(201).json({ conversationId: newConv._id });
    } catch (error) {
        console.error("Error creating group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const addGroupMember = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const { userId } = req.body;
        
        const isParticipant = await ConversationParticipant.findOne({ conversationId, userId: req.user._id });
        if (!isParticipant) return res.status(403).json({ error: "Access denied" });
        
        const alreadyIn = await ConversationParticipant.findOne({ conversationId, userId });
        if (alreadyIn) return res.status(400).json({ error: "User already in group" });
        
        await ConversationParticipant.create({ conversationId, userId });
        res.status(200).json({ message: "User added" });
    } catch (error) {
        console.error("Error adding member:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const leaveGroup = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        await ConversationParticipant.deleteOne({ conversationId, userId: req.user._id });
        res.status(200).json({ message: "Left group" });
    } catch (error) {
        console.error("Error leaving group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateGroup = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const { groupName, groupImage } = req.body;
        
        const conv = await Conversation.findById(conversationId);
        if (!conv) return res.status(404).json({ error: "Group not found" });
        
        if (conv.adminId?.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: "Only admin can update group" });
        }
        
        if (groupName) conv.groupName = groupName;
        if (groupImage) conv.groupImage = groupImage; // Would need cloudinary upload normally, assume URL for now
        await conv.save();
        
        res.status(200).json(conv);
    } catch (error) {
        console.error("Error updating group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const reactToMessage = async (req, res) => {
    try {
        const { id: messageId } = req.params;
        const { emoji } = req.body;
        const myId = req.user._id;
        
        const msg = await Message.findById(messageId);
        if (!msg) return res.status(404).json({ error: "Message not found" });
        
        const existingReactIndex = msg.reactions.findIndex(r => r.userId.toString() === myId.toString() && r.emoji === emoji);
        
        if (existingReactIndex > -1) {
            msg.reactions.splice(existingReactIndex, 1);
        } else {
            msg.reactions.push({ emoji, userId: myId });
        }
        await msg.save();
        
        const participants = await ConversationParticipant.find({ conversationId: msg.conversationId });
        participants.forEach(p => {
            const receiverSocketId = getReceiverSocketId(p.userId.toString());
            if (receiverSocketId) {

export const createGroup = async (req, res) => {
    try {
        const { groupName, memberIds } = req.body;
        const myId = req.user._id;
        if (!groupName || !memberIds || memberIds.length === 0) {
            return res.status(400).json({ error: "Group name and at least one member required" });
        }
        
        const newConv = new Conversation({
            isGroup: true,
            groupName,
            adminId: myId
        });
        await newConv.save();
        
        const participants = memberIds.map(id => ({ conversationId: newConv._id, userId: id }));
        participants.push({ conversationId: newConv._id, userId: myId });
        await ConversationParticipant.insertMany(participants);
        
        res.status(201).json({ conversationId: newConv._id });
    } catch (error) {
        console.error("Error creating group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const addGroupMember = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const { userId } = req.body;
        
        const isParticipant = await ConversationParticipant.findOne({ conversationId, userId: req.user._id });
        if (!isParticipant) return res.status(403).json({ error: "Access denied" });
        
        const alreadyIn = await ConversationParticipant.findOne({ conversationId, userId });
        if (alreadyIn) return res.status(400).json({ error: "User already in group" });
        
        await ConversationParticipant.create({ conversationId, userId });
        res.status(200).json({ message: "User added" });
    } catch (error) {
        console.error("Error adding member:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const leaveGroup = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        await ConversationParticipant.deleteOne({ conversationId, userId: req.user._id });
        res.status(200).json({ message: "Left group" });
    } catch (error) {
        console.error("Error leaving group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateGroup = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const { groupName, groupImage } = req.body;
        
        const conv = await Conversation.findById(conversationId);
        if (!conv) return res.status(404).json({ error: "Group not found" });
        
        if (conv.adminId?.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: "Only admin can update group" });
        }
        
        if (groupName) conv.groupName = groupName;
        if (groupImage) conv.groupImage = groupImage; // Would need cloudinary upload normally, assume URL for now
        await conv.save();
        
        res.status(200).json(conv);
    } catch (error) {
        console.error("Error updating group:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const reactToMessage = async (req, res) => {
    try {
        const { id: messageId } = req.params;
        const { emoji } = req.body;
        const myId = req.user._id;
        
        const msg = await Message.findById(messageId);
        if (!msg) return res.status(404).json({ error: "Message not found" });
        
        const existingReactIndex = msg.reactions.findIndex(r => r.userId.toString() === myId.toString() && r.emoji === emoji);
        
        if (existingReactIndex > -1) {
            msg.reactions.splice(existingReactIndex, 1);
        } else {
            msg.reactions.push({ emoji, userId: myId });
        }
        await msg.save();
        
        const participants = await ConversationParticipant.find({ conversationId: msg.conversationId });
        participants.forEach(p => {
            const receiverSocketId = getReceiverSocketId(p.userId.toString());
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("messageReaction", { messageId, reactions: msg.reactions });
            }
        });
        
        res.status(200).json(msg.reactions);
    } catch (error) {
        console.error("Error reacting:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const editMessage = async (req, res) => {
    try {
        const { id: messageId } = req.params;
        const { text } = req.body;
        const myId = req.user._id;

        const msg = await Message.findById(messageId);
        if (!msg) return res.status(404).json({ error: "Message not found" });

        if (msg.senderId.toString() !== myId.toString()) {
            return res.status(403).json({ error: "You can only edit your own messages" });
        }

        msg.text = text;
        msg.isEdited = true;
        await msg.save();

        const participants = await ConversationParticipant.find({ conversationId: msg.conversationId });
        participants.forEach(p => {
            const receiverSocketId = getReceiverSocketId(p.userId.toString());
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("messageEdited", msg);
            }
        });

        res.status(200).json(msg);
    } catch (error) {
        console.error("Error editing message:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteMessage = async (req, res) => {
    try {
        const { id: messageId } = req.params;
        const myId = req.user._id;

        const msg = await Message.findById(messageId);
        if (!msg) return res.status(404).json({ error: "Message not found" });

        if (msg.senderId.toString() !== myId.toString()) {
            return res.status(403).json({ error: "You can only delete your own messages" });
        }

        const conversationId = msg.conversationId;
        await Message.findByIdAndDelete(messageId);

        // Check if it was pinned and remove pin
        const conv = await Conversation.findById(conversationId);
        if (conv.pinnedMessageId?.toString() === messageId.toString()) {
            conv.pinnedMessageId = null;
            await conv.save();
            // Emit unpin event
            const participants = await ConversationParticipant.find({ conversationId });
            participants.forEach(p => {
                const receiverSocketId = getReceiverSocketId(p.userId.toString());
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit("messagePinned", { conversationId, pinnedMessageId: null });
                }
            });
        }

        const participants = await ConversationParticipant.find({ conversationId });
        participants.forEach(p => {
            const receiverSocketId = getReceiverSocketId(p.userId.toString());
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("messageDeleted", { messageId, conversationId });
            }
        });

        res.status(200).json({ message: "Message deleted" });
    } catch (error) {
        console.error("Error deleting message:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const pinConversation = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const myId = req.user._id;

        const participant = await ConversationParticipant.findOne({ conversationId, userId: myId });
        if (!participant) {
            return res.status(403).json({ error: "Access denied" });
        }

        participant.isPinned = !participant.isPinned;
        await participant.save();

        res.status(200).json({ isPinned: participant.isPinned });
    } catch (error) {
        console.error("Error pinning conversation:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const renameConversation = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const { contactAlias } = req.body;
        const myId = req.user._id;

        const participant = await ConversationParticipant.findOne({ conversationId, userId: myId });
        if (!participant) {
            return res.status(403).json({ error: "Access denied" });
        }

        participant.contactAlias = contactAlias || "";
        await participant.save();

        res.status(200).json({ contactAlias: participant.contactAlias });
    } catch (error) {
        console.error("Error renaming conversation:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteConversation = async (req, res) => {
    try {
        const { id: conversationId } = req.params;
        const myId = req.user._id;

        const participant = await ConversationParticipant.findOne({ conversationId, userId: myId });
        if (!participant) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Just delete the participant record to hide it from this user's sidebar.
        // The messages still exist, and if the other user sends a message, they might be re-added,
        // but for now this effectively "deletes" the conversation for this user.
        await ConversationParticipant.deleteOne({ _id: participant._id });

        res.status(200).json({ message: "Conversation deleted" });
    } catch (error) {
        console.error("Error deleting conversation:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};
