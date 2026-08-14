import mongoose from "mongoose";
import dotenv from "dotenv";
import Conversation from "./src/models/conversation.model.js";
import ConversationParticipant from "./src/models/conversationParticipant.model.js";
import User from "./src/models/user.model.js";

dotenv.config({ path: "./src/.env" });

// Temporary schema for migration
const OldMessageSchema = new mongoose.Schema({
    senderId: mongoose.Schema.Types.ObjectId,
    receiverId: mongoose.Schema.Types.ObjectId,
    conversationId: mongoose.Schema.Types.ObjectId,
    text: String,
    image: String,
    createdAt: Date,
    updatedAt: Date
}, { strict: false, collection: "messages" });

const OldMessage = mongoose.model("OldMessage", OldMessageSchema);

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to DB");

        const messages = await OldMessage.find({ conversationId: { $exists: false } }).lean();
        console.log(`Found ${messages.length} legacy messages to migrate.`);

        const conversationMap = new Map(); // key: "id1_id2" (sorted) -> value: conversationId

        for (const msg of messages) {
            const id1 = msg.senderId.toString();
            const id2 = msg.receiverId.toString();
            
            // Sort IDs to ensure same conversation regardless of who sent it
            const sortedIds = [id1, id2].sort();
            const key = `${sortedIds[0]}_${sortedIds[1]}`;

            let convId = conversationMap.get(key);

            if (!convId) {
                // Check if we already created it in DB
                // But since it's a migration, it's safer to just create it if we haven't seen it in our map
                const newConv = new Conversation({
                    isGroup: false,
                    lastMessageAt: msg.createdAt,
                });
                await newConv.save();
                convId = newConv._id;

                // Add participants
                await ConversationParticipant.create([
                    { conversationId: convId, userId: sortedIds[0] },
                    { conversationId: convId, userId: sortedIds[1] }
                ]);

                conversationMap.set(key, convId);
                console.log(`Created conversation ${convId} for ${sortedIds[0]} and ${sortedIds[1]}`);
            } else {
                // Update lastMessageAt if needed (will just take the latest one implicitly if messages are sorted, 
                // but here they aren't. We can do it later if needed).
            }

            // Update the message document
            await OldMessage.updateOne(
                { _id: msg._id },
                { 
                    $set: { conversationId: convId },
                    $unset: { receiverId: 1 } 
                }
            );
        }

        console.log("Migration complete!");
        process.exit(0);
    } catch (err) {
        console.error("Migration failed:", err);
        process.exit(1);
    }
};

migrate();
