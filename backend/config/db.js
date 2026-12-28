const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        console.log("Connecting to MongoDB Atlas...");

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Atlas Connected Successfully!");
    }
    catch (error) {
        console.log("MongoDB Connection Failed:", error.message);
        throw error;
    }
};

module.exports = connectDB;