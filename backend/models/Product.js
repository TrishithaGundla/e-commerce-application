const mongoose = require("mongoose");

const footwearTypes = {
    Men: ["Shoes", "Running Shoes", "Boots", "Sandals"],
    Women: ["Shoes", "Heels", "Flats"]
};

const productSchema = new mongoose.Schema({
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true
    },
    name: {
        type: String,
        required: true
    },
    description: String,
    category: {
        type: String,
        required: true
    },
    subcategory: {
        type: String,
        enum: ["Men", "Women", "Kids", "Accessories"],
        required: function () { return this.category === "Fashion" || this.category === "Footwear"; },
        validate: {
            validator: function (value) {
                if (!value) return true;
                if (this.category === "Fashion") return ["Men", "Women", "Kids", "Accessories"].includes(value);
                return this.category === "Footwear" && Object.hasOwn(footwearTypes, value);
            },
            message: "Choose a subcategory for the selected category."
        }
    },
    type: {
        type: String,
        required: function () { return this.category === "Footwear"; },
        validate: {
            validator: function (value) {
                return !value || (this.category === "Footwear" && footwearTypes[this.subcategory]?.includes(value));
            },
            message: "Choose a footwear type for the selected subcategory."
        }
    },
    price: {
        type: Number,
        required: true
    },
    image: {
        type: String,
        required: true
    },
    stock: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

productSchema.statics.footwearTypes = footwearTypes;
module.exports = mongoose.model("Product", productSchema);
