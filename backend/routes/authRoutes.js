const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/user");
const authenticateUser = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const cookieOptions = {
    httpOnly: true,
    secure: false,
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000
};

const signToken = userId => jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
);

router.post("/register", async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({ success: false, message: "Please fill all fields" });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Password must contain at least 8 characters" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ success: false, message: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await new User({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "customer"
        }).save();

        res.status(201).json({ success: true, message: "Registration successful!" });
    } catch (error) {
        console.error("Customer Registration Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

router.post("/seller/register", async (req, res) => {
    try {
        const {
            firstName, lastName, email, password, confirmPassword,
            storeName, storeDescription, phone
        } = req.body;

        if (!firstName || !lastName || !email || !password ||
            !confirmPassword || !storeName || !storeDescription || !phone) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required seller fields"
            });
        }
        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ success: false, message: "Enter a valid email address" });
        }
        const phoneDigits = phone.replace(/[^0-9]/g, "");
        if (phoneDigits.length < 7 || phoneDigits.length > 15) {
            return res.status(400).json({ success: false, message: "Enter a valid phone number" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ success: false, message: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await new User({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "seller",
            storeName: storeName.trim(),
            storeDescription: (storeDescription || "").trim(),
            phone: phone.trim()
        }).save();

        res.status(201).json({
            success: true,
            message: "Seller registration successful!"
        });
    } catch (error) {
        console.error("Seller Registration Error:", error);
        res.status(error.name === "ValidationError" ? 400 : 500).json({
            success: false,
            message: error.name === "ValidationError"
                ? error.message
                : "Unable to register seller"
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Please enter email and password" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found. Please register first."
            });
        }
        if (!await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ success: false, message: "Incorrect password" });
        }
        if (user.role && user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Use the appropriate login for this account"
            });
        }
        if (user.active === false) {
            return res.status(403).json({ success: false, message: "This account has been deactivated" });
        }

        const token = signToken(user._id);
        res.cookie("token", token, cookieOptions);
        res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: "customer"
            }
        });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

router.post("/seller/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Please enter email and password" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({ success: false, message: "Seller account not found" });
        }
        if (!await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ success: false, message: "Incorrect password" });
        }
        if (user.role !== "seller") {
            return res.status(403).json({
                success: false,
                message: "This account is not a seller account"
            });
        }
        if (user.active === false) {
            return res.status(403).json({ success: false, message: "This account has been deactivated" });
        }

        const token = signToken(user._id);
        res.cookie("token", token, cookieOptions);
        res.status(200).json({
            success: true,
            message: "Seller login successful!",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: "seller",
                storeName: user.storeName,
                storeDescription: user.storeDescription,
                phone: user.phone
            }
        });

    } catch (error) {
        console.error("Seller Login Error:", error);
        res.status(500).json({ success: false, message: "Unable to log in" });
    }
});

router.post("/admin/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Please enter email and password" });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({ success: false, message: "Admin account not found" });
        }
        if (!await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ success: false, message: "Incorrect password" });
        }
        if (user.role !== "admin") {
            return res.status(403).json({ success: false, message: "This account is not an admin account" });
        }
        if (user.active === false) {
            return res.status(403).json({ success: false, message: "This account has been deactivated" });
        }
        const token = signToken(user._id);
        res.cookie("token", token, cookieOptions);
        res.status(200).json({
            success: true,
            message: "Admin login successful!",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: "admin"
            }
        });
    } catch (error) {
        console.error("Admin Login Error:", error);
        res.status(500).json({ success: false, message: "Unable to log in" });
    }
});

router.get("/profile", authenticateUser, async (req, res) => {
    const user = req.user;
    res.status(200).json({
        success: true,
        profile: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role || "customer",
            storeName: user.storeName || "",
            storeDescription: user.storeDescription || "",
            phone: user.phone,
            alternatePhone: user.alternatePhone,
            dateOfBirth: user.dateOfBirth,
            gender: user.gender,
            profilePicture: user.profilePicture,
            addresses: user.addresses
        }
    });
});

router.put("/profile", authenticateUser, async (req, res) => {
    try {
        const allowedFields = [
            "firstName", "lastName", "phone", "alternatePhone",
            "dateOfBirth", "gender", "profilePicture", "addresses"
        ];
        const updates = {};
        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        }
        if (!Object.keys(updates).length) {
            return res.status(400).json({ success: false, message: "No profile details provided" });
        }
        if ((updates.firstName !== undefined &&
            (typeof updates.firstName !== "string" || !updates.firstName.trim())) ||
            (updates.lastName !== undefined &&
            (typeof updates.lastName !== "string" || !updates.lastName.trim()))) {
            return res.status(400).json({
                success: false,
                message: "First name and last name cannot be empty"
            });
        }
        if (updates.profilePicture !== undefined &&
            (typeof updates.profilePicture !== "string" ||
            updates.profilePicture.length > 7 * 1024 * 1024)) {
            return res.status(400).json({
                success: false,
                message: "Invalid or oversized profile picture"
            });
        }
        if (updates.addresses !== undefined) {
            if (!Array.isArray(updates.addresses)) {
                return res.status(400).json({ success: false, message: "Invalid addresses" });
            }
            const validAddressFields = [
                "id", "type", "fullName", "mobile", "house", "street",
                "landmark", "city", "state", "postalCode", "country", "isDefault"
            ];
            updates.addresses = updates.addresses.map(address => {
                if (!address || typeof address !== "object" || Array.isArray(address)) {
                    throw new Error("Invalid address");
                }
                const cleanAddress = {};
                for (const field of validAddressFields) {
                    if (Object.prototype.hasOwnProperty.call(address, field)) {
                        cleanAddress[field] = address[field];
                    }
                }
                if (!cleanAddress.id) throw new Error("Address ID is required");
                return cleanAddress;
            });
        }
        if (updates.firstName !== undefined) updates.firstName = updates.firstName.trim();
        if (updates.lastName !== undefined) updates.lastName = updates.lastName.trim();

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        );
        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile: {
                id: updatedUser._id,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                email: updatedUser.email,
                role: updatedUser.role || "customer",
                storeName: updatedUser.storeName || "",
                storeDescription: updatedUser.storeDescription || "",
                phone: updatedUser.phone,
                alternatePhone: updatedUser.alternatePhone,
                dateOfBirth: updatedUser.dateOfBirth,
                gender: updatedUser.gender,
                profilePicture: updatedUser.profilePicture,
                addresses: updatedUser.addresses
            }
        });
    } catch (error) {
        console.error("Update Profile Error:", error);
        res.status(400).json({
            success: false,
            message: error.message || "Unable to update profile"
        });
    }
});

router.put("/seller/profile", authenticateUser, authorizeRoles("seller"), async (req, res) => {
    try {
        const allowedFields = ["firstName", "lastName", "phone", "storeName", "storeDescription"];
        const updates = {};
        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) updates[field] = req.body[field];
        }
        if (!Object.keys(updates).length) {
            return res.status(400).json({ success: false, message: "No seller profile details provided" });
        }
        for (const field of ["firstName", "lastName", "storeName"]) {
            if (updates[field] !== undefined &&
                (typeof updates[field] !== "string" || !updates[field].trim())) {
                return res.status(400).json({ success: false, message: `${field} cannot be empty` });
            }
            if (typeof updates[field] === "string") updates[field] = updates[field].trim();
        }
        if (updates.storeDescription !== undefined) {
            if (typeof updates.storeDescription !== "string") {
                return res.status(400).json({ success: false, message: "Invalid store description" });
            }
            updates.storeDescription = updates.storeDescription.trim();
        }
        if (updates.phone !== undefined &&
            (typeof updates.phone !== "string" || !updates.phone.trim())) {
            return res.status(400).json({ success: false, message: "Invalid phone number" });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        );
        res.status(200).json({
            success: true,
            message: "Seller profile updated",
            profile: {
                id: updatedUser._id,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                email: updatedUser.email,
                role: "seller",
                phone: updatedUser.phone,
                storeName: updatedUser.storeName,
                storeDescription: updatedUser.storeDescription
            }
        });
    } catch (error) {
        console.error("Update Seller Profile Error:", error);
        res.status(400).json({
            success: false,
            message: error.message || "Unable to update seller profile"
        });
    }
});

module.exports = router;
