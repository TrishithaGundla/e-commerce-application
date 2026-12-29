const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
    id: { type: String, required: true },
    type: { type: String, default: "Home" },
    fullName: { type: String, default: "" },
    mobile: { type: String, default: "" },
    house: { type: String, default: "" },
    street: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    country: { type: String, default: "" },
    isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["customer", "seller", "admin"],
        default: "customer"
    },
    active: {
        type: Boolean,
        default: true
    },
    storeName: {
        type: String,
        trim: true,
        required: function () { return this.role === "seller"; }
    },
    storeDescription: {
        type: String,
        trim: true,
        default: ""
    },

    phone: { type: String, default: "" },
    alternatePhone: { type: String, default: "" },
    dateOfBirth: { type: String, default: "" },
    gender: { type: String, default: "" },
    profilePicture: { type: String, default: "" },

    addresses: {
        type: [addressSchema],
        default: []
    }

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);