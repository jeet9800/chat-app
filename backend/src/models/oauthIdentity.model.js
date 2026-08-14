import mongoose from "mongoose";

const oauthIdentitySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        provider: {
            type: String,
            required: true, // e.g., 'google'
        },
        providerAccountId: {
            type: String,
            required: true, // e.g., google 'sub'
        }
    },
    { timestamps: true }
);

// Ensure a provider account can only be linked once
oauthIdentitySchema.index({ provider: 1, providerAccountId: 1 }, { unique: true });

const OAuthIdentity = mongoose.model("OAuthIdentity", oauthIdentitySchema);
export default OAuthIdentity;
