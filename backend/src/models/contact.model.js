import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
    {
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        contactId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        savedName: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

contactSchema.index({ ownerId: 1, contactId: 1 }, { unique: true });

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;
