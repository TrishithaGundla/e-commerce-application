const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const authenticateUser = require("../middleware/authMiddleware");

const cookieOptions = {
    httpOnly: true,
    secure: false, // For localhost development
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000
};

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

router.post("/register", async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;

        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please fill all fields"
            });
        }
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            firstName,
            lastName,
            email,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            success: true,
            message: "Registration successful!"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter email and password"
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found. Please register first."
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Incorrect password"
            });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // Store token in secure HTTP-only cookie
        res.cookie("token", token, cookieOptions);

        res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// GET logged-in user's profile
router.get("/profile", authenticateUser, async (req, res) => {
    try {
        const user = req.user;

        res.status(200).json({
            success: true,
            profile: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                alternatePhone: user.alternatePhone,
                dateOfBirth: user.dateOfBirth,
                gender: user.gender,
                profilePicture: user.profilePicture,
                addresses: user.addresses
            }
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
});


// UPDATE logged-in user's profile
router.put("/profile", authenticateUser, async (req, res) => {
    try {
        const allowedFields = [
            "firstName",
            "lastName",
            "phone",
            "alternatePhone",
            "dateOfBirth",
            "gender",
            "profilePicture",
            "addresses"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No profile details provided"
            });
        }

        if (
            (updates.firstName !== undefined &&
                (typeof updates.firstName !== "string" || !updates.firstName.trim())) ||
            (updates.lastName !== undefined &&
                (typeof updates.lastName !== "string" || !updates.lastName.trim()))
        ) {
            return res.status(400).json({
                success: false,
                message: "First name and last name cannot be empty"
            });
        }

        if (
            updates.profilePicture !== undefined &&
            (typeof updates.profilePicture !== "string" ||
                updates.profilePicture.length > 7 * 1024 * 1024)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or oversized profile picture"
            });
        }

        if (updates.addresses !== undefined) {
            if (!Array.isArray(updates.addresses)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid addresses"
                });
            }

            const validAddressFields = [
                "id", "type", "fullName", "mobile", "house",
                "street", "landmark", "city", "state",
                "postalCode", "country", "isDefault"
            ];

            updates.addresses = updates.addresses.map(address => {
                if (!address || typeof address !== "object" ||
                    Array.isArray(address)) {
                    throw new Error("Invalid address");
                }

                const cleanAddress = {};

                for (const field of validAddressFields) {
                    if (Object.prototype.hasOwnProperty.call(address, field)) {
                        cleanAddress[field] = address[field];
                    }
                }

                if (!cleanAddress.id) {
                    throw new Error("Address ID is required");
                }

                return cleanAddress;
            });
        }

        if (updates.firstName !== undefined) {
            updates.firstName = updates.firstName.trim();
        }

        if (updates.lastName !== undefined) {
            updates.lastName = updates.lastName.trim();
        }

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

module.exports = router;