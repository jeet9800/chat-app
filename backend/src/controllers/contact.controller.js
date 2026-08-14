import User from "../models/user.model.js";
import Contact from "../models/contact.model.js";

export const getContacts = async (req, res) => {
    try {
        const ownerId = req.user._id;

        // Fetch contacts and populate the contact user details
        const contacts = await Contact.find({ ownerId })
            .populate("contactId", "-password")
            .sort({ createdAt: -1 });

        // Extract the user details and combine with savedName
        const formattedContacts = contacts.map((c) => {
            const userObj = c.contactId.toObject();
            return {
                ...userObj,
                contactRecordId: c._id,
                savedName: c.savedName,
            };
        });

        res.status(200).json(formattedContacts);
    } catch (error) {
        console.error("Error in getContacts: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const searchUserByEmail = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: "Email is required to search" });
        }

        if (email === req.user.email) {
            return res.status(400).json({ error: "You cannot add yourself as a contact" });
        }

        const user = await User.findOne({ email }).select("-password");

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error("Error in searchUserByEmail: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const addContact = async (req, res) => {
    try {
        const { contactId, savedName } = req.body;
        const ownerId = req.user._id;

        if (contactId === ownerId.toString()) {
            return res.status(400).json({ error: "You cannot add yourself as a contact" });
        }

        // Verify the user exists
        const userExists = await User.findById(contactId);
        if (!userExists) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if already a contact
        const existingContact = await Contact.findOne({ ownerId, contactId });
        if (existingContact) {
            const populatedContact = await Contact.findById(existingContact._id).populate("contactId", "-password");
            const formattedContact = {
                ...populatedContact.contactId.toObject(),
                contactRecordId: populatedContact._id,
                savedName: populatedContact.savedName,
            };
            return res.status(200).json(formattedContact);
        }

        const newContact = new Contact({
            ownerId,
            contactId,
            savedName: savedName || userExists.fullname,
        });

        await newContact.save();

        const populatedContact = await Contact.findById(newContact._id).populate("contactId", "-password");
        
        const formattedContact = {
            ...populatedContact.contactId.toObject(),
            contactRecordId: populatedContact._id,
            savedName: populatedContact.savedName,
        };

        res.status(201).json(formattedContact);
    } catch (error) {
        console.error("Error in addContact: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};
