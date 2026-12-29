require("dotenv").config();
const readline = require("readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const User = require("../models/user");

const prompt = question => {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise(resolve => {
        rl.question(question, answer => {
            rl.close();
            resolve(answer.trim());
        });
    });
};

const promptPassword = question => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
        throw new Error(
            "Password input requires an interactive terminal. " +
            "Set ADMIN_PASSWORD in the environment instead."
        );
    }

    return new Promise((resolve, reject) => {
        let password = "";
        process.stdout.write(question);
        process.stdin.setRawMode(true);
        process.stdin.resume();
        process.stdin.setEncoding("utf8");

        const cleanup = () => {
            process.stdin.removeListener("data", onData);
            process.stdin.setRawMode(false);
            process.stdin.pause();
            process.stdout.write("\n");
        };

        const onData = data => {
            for (const character of data) {
                if (character === "\r" || character === "\n") {
                    cleanup();
                    resolve(password);
                    return;
                }
                if (character === "\u0003") {
                    cleanup();
                    reject(new Error("Admin creation cancelled."));
                    return;
                }
                if (character === "\u007f" || character === "\b") {
                    password = password.slice(0, -1);
                    continue;
                }
                if (character >= " ") password += character;
            }
        };

        process.stdin.on("data", onData);
    });
};

const readValue = async (envName, question) => {
    const environmentValue = process.env[envName];
    if (environmentValue !== undefined && environmentValue.trim()) {
        return environmentValue.trim();
    }
    return prompt(question);
};

const readPassword = async () => {
    const environmentValue = process.env.ADMIN_PASSWORD;
    if (environmentValue !== undefined && environmentValue.length) {
        return environmentValue;
    }
    return promptPassword("Admin password (input hidden): ");
};

const validateEmail = email =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const createAdmin = async () => {
    const firstName = await readValue(
        "ADMIN_FIRST_NAME",
        "Admin first name: "
    );
    const lastName = await readValue(
        "ADMIN_LAST_NAME",
        "Admin last name: "
    );
    const email = (await readValue(
        "ADMIN_EMAIL",
        "Admin email: "
    )).toLowerCase();
    const password = await readPassword();

    if (!firstName || !lastName || !email || !password) {
        throw new Error("First name, last name, email and password are required.");
    }
    if (!validateEmail(email)) {
        throw new Error("Enter a valid admin email address.");
    }
    if (password.length < 12) {
        throw new Error("Admin password must contain at least 12 characters.");
    }

    await connectDB();

    const existing = await User.findOne({ email });

    if (existing) {
        if (existing.role === "admin") {
            console.log(
                "An admin account with this email already exists. " +
                "No account data was changed."
            );
            return;
        }

        throw new Error(
            `This email already belongs to a ${existing.role || "customer"} account. ` +
            "The account was not changed. Use a separate admin email."
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await new User({
        firstName,
        lastName,
        email,
        password: passwordHash,
        role: "admin",
        active: true
    }).save();

    console.log("First admin account created successfully.");
};

createAdmin()
    .catch(error => {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
