import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
    {
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        conversationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
            index: true,
        },
        text: {
            type: String,
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
        image: {
            type: String,
        },
        audio: {
            type: String,
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            }
        ],
        reactions: [
            {
                emoji: { type: String, required: true },
                userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            }
        ],
    },
    { timestamps: true } // This automatically adds createdAt and updatedAt fields
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
