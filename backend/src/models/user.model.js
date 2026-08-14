import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        
        email: {
            type: String,
            required: true,
            unique: true,
        },
        fullname: {
            type: String,
            required: true,
        },
        password: {
            type: String,
            required: false,
        },
        profilePicture: {
            type: String,
            default: "",
        },
        emailVerified: {
            type: Boolean,
            default: false,
        },
    },
    {timestamps: true}
)

const User = mongoose.model("User",userSchema);

export default User;
