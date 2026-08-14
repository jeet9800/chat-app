import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils.js";
import cloudinary from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";
import VerificationToken from "../models/verificationToken.model.js";
import OAuthIdentity from "../models/oauthIdentity.model.js";
import { EmailService } from "../services/email.service.js";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleAuth = async (req, res) => {
    const { credential } = req.body;
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        const { sub, email, name, picture } = payload;

        let oauthIdentity = await OAuthIdentity.findOne({ provider: "google", providerAccountId: sub });

        if (oauthIdentity) {
            // Existing OAuth account, just log them in
            const user = await User.findById(oauthIdentity.userId);
            generateToken(user._id, res);
            return res.status(200).json({
                _id: user._id,
                fullname: user.fullname,
                email: user.email,
                profilePicture: user.profilePicture,
                emailVerified: user.emailVerified
            });
        }

        // OAuth identity not found, check if a User exists with this email
        let user = await User.findOne({ email });

        if (user) {
            // Safely link accounts
            oauthIdentity = new OAuthIdentity({
                userId: user._id,
                provider: "google",
                providerAccountId: sub
            });
            await oauthIdentity.save();

            // Google verifying the email overrides any local unverified status
            if (!user.emailVerified) {
                user.emailVerified = true;
                await user.save();
            }
        } else {
            // New user entirely
            user = new User({
                email,
                fullname: name,
                profilePicture: picture || "",
                emailVerified: true // Google verified
            });
            await user.save();

            oauthIdentity = new OAuthIdentity({
                userId: user._id,
                provider: "google",
                providerAccountId: sub
            });
            await oauthIdentity.save();
        }

        generateToken(user._id, res);
        res.status(200).json({
            _id: user._id,
            fullname: user.fullname,
            email: user.email,
            profilePicture: user.profilePicture,
            emailVerified: user.emailVerified
        });
    } catch (error) {
        console.log("error in googleAuth", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const signup = async(req,res)=>{
const {email,password,fullName} = req.body;   
    try {
        if(!fullName || !email || !password){
            return res.status(400).json({error: "All fields are required"});
        }
        
        if(password.length < 6){
            return res.status(400).json({error: "Password is too short"});
        }

        const user = await User.findOne({email});
        if(user){
            return res.status(400).json({error: "User already exists"});
        }    
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password,salt);
        
        const newUser = new User({
            fullname: fullName,
            email,
            password: hashedPassword,
            emailVerified: false
        });
        
        await newUser.save();

        // Generate 6-digit verification code
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const codeSalt = await bcrypt.genSalt(10);
        const hashedCode = await bcrypt.hash(verificationCode, codeSalt);

        const vToken = new VerificationToken({
            userId: newUser._id,
            tokenHash: hashedCode,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
        });
        await vToken.save();

        await EmailService.sendVerificationEmail(newUser.email, verificationCode);

        // Generate token and session so they can verify via the frontend immediately
        generateToken(newUser._id, res);

        res.status(201).json({
            _id: newUser._id,
            fullname: newUser.fullname,
            email: newUser.email,
            profilePicture: newUser.profilePicture,
            emailVerified: newUser.emailVerified
        });
   } catch (error) {
    console.log("error in signup", error.message);
    res.status(500).json({error: "Internal Server Error"});
   }
}

export const verifyEmail = async (req, res) => {
    const { code } = req.body;
    try {
        const userId = req.user._id;

        const vToken = await VerificationToken.findOne({ userId });
        if (!vToken) {
            return res.status(400).json({ error: "Invalid or expired verification code" });
        }

        if (vToken.expiresAt < new Date()) {
            await VerificationToken.deleteOne({ _id: vToken._id });
            return res.status(400).json({ error: "Verification code has expired" });
        }

        const isMatch = await bcrypt.compare(code, vToken.tokenHash);
        if (!isMatch) {
            return res.status(400).json({ error: "Invalid verification code" });
        }

        // Mark user verified
        const updatedUser = await User.findByIdAndUpdate(userId, { emailVerified: true }, { new: true }).select("-password");
        await VerificationToken.deleteOne({ _id: vToken._id });

        res.status(200).json(updatedUser);
    } catch (error) {
        console.log("error in verifyEmail", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};
export const login = async (req,res)=>{
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        
        if (!user) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        generateToken(user._id, res);

        res.status(200).json({
            _id: user._id,
            fullname: user.fullname,
            email: user.email,
            profilePicture: user.profilePicture
        });
    } catch (error) {
        console.log("error in login", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const logout = (req,res)=>{
    try {
        res.cookie("jwt", "", { maxAge: 0 });
        res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.log("error in logout", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { profilePicture, fullname } = req.body;
        const userId = req.user._id;

        if (!profilePicture && !fullname) {
            return res.status(400).json({ error: "Please provide profile picture or fullname to update" });
        }

        let updatedData = {};

        if (fullname) {
            updatedData.fullname = fullname;
        }

        if (profilePicture) {
            const uploadResponse = await cloudinary.uploader.upload(profilePicture);
            updatedData.profilePicture = uploadResponse.secure_url;
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            updatedData,
            { new: true }
        ).select("-password");

        io.emit("userUpdated", updatedUser);

        res.status(200).json(updatedUser);
    } catch (error) {
        console.log("error in update profile:", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const checkAuth = (req, res) => {
    try {
        res.status(200).json(req.user);
    } catch (error) {
        console.log("Error in checkAuth controller", error.message);
        res.status(500).json({ error: "Internal Server Error" });
    }
};