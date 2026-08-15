import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        isGroup: {
            type: Boolean,
            default: false,
        },
        lastMessageAt: {
            type: Date,
            default: Date.now,
        },
        pinnedMessageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message",
        },
        groupName: {
            type: String,
        },
        groupImage: {
            type: String,
        },
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
