require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/user");

const createAdmin = async () => {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";
    const firstName = (process.env.ADMIN_FIRST_NAME || "ShopEase").trim();
    const lastName = (process.env.ADMIN_LAST_NAME || "Admin").trim();

    if (!email || !password || password.length < 12) {
        throw new Error("Set ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD before running this script.");
    }

    await connectDB();
    const existing = await User.findOne({ email });
    if (existing && existing.role !== "admin") {
        throw new Error("This email belongs to a customer or seller. Use a separate admin email.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    if (existing) {
        existing.password = passwordHash;
        existing.firstName = firstName;
        existing.lastName = lastName;
        existing.role = "admin";
        existing.active = true;
        await existing.save();
        console.log("Existing admin account updated.");
    } else {
        await new User({
            firstName,
            lastName,
            email,
            password: passwordHash,
            role: "admin",
            active: true
        }).save();
        console.log("Admin account created.");
    }
    process.exit(0);
};

createAdmin().catch(error => {
    console.error("Admin seed failed:", error.message);
    process.exit(1);
});
