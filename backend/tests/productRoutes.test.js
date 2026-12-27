const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const Product = require("../models/Product");
const routes = require("../routes/productRoutes");

const id = "0123456789abcdef01234567";
const rows = [{ _id: id, name: "Desk lamp", category: "Home", price: 25, stock: 3 }];
let server;
let base;
let lastFilter;
let lastSort;
const originals = { find: Product.find, countDocuments: Product.countDocuments, distinct: Product.distinct, findById: Product.findById };
before(async () => {
    Product.find = filter => {
        lastFilter = filter;
        const query = {
            sort(value) { lastSort = value; return query; },
            skip() { return query; },
            limit() { return query; },
            lean() { return Promise.resolve(rows); }
        };
        return query;
    };
    Product.countDocuments = async () => rows.length;
    Product.distinct = async () => ["Home"];
    Product.findById = value => ({ lean: async () => value === id ? rows[0] : null });
    const app = express();
    app.use("/api/products", routes);
    await new Promise(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
    base = `http://127.0.0.1:${server.address().port}/api/products`;
});
after(async () => {
    Object.assign(Product, originals);
    if (server) await new Promise(resolve => server.close(resolve));
});

test("browse returns pagination, categories and requested filters", async () => {
    const response = await fetch(base + "/browse?search=lamp&category=Home&minPrice=10&maxPrice=50&sort=price-asc");
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.total, 1);
    assert.deepEqual(data.categories, ["Home"]);
    assert.equal(lastFilter.category, "Home");
    assert.deepEqual(lastFilter.price, { $gte: 10, $lte: 50 });
    assert.deepEqual(lastSort, { price: 1, _id: 1 });
});
test("invalid price ranges are rejected", async () => {
    assert.equal((await fetch(base + "/browse?minPrice=50&maxPrice=10")).status, 400);
});
test("product details distinguish invalid, missing and existing IDs", async () => {
    assert.equal((await fetch(base + "/invalid")).status, 400);
    assert.equal((await fetch(base + "/111111111111111111111111")).status, 404);
    const response = await fetch(base + "/" + id);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).name, "Desk lamp");
});

test("Fashion subcategories are applied to the product filter", async () => {
    for (const subcategory of ["Men", "Women", "Kids", "Accessories"]) {
        const response = await fetch(base + "/browse?category=Fashion&subcategory=" + subcategory);
        assert.equal(response.status, 200);
        assert.equal(lastFilter.category, "Fashion");
        assert.equal(lastFilter.subcategory, subcategory);
    }
});
test("invalid or non-Fashion subcategories are rejected", async () => {
    assert.equal((await fetch(base + "/browse?category=Fashion&subcategory=Other")).status, 400);
    assert.equal((await fetch(base + "/browse?category=Home&subcategory=Men")).status, 400);
    assert.equal((await fetch(base + "/browse?subcategory=Men")).status, 400);
});
test("Fashion products require a valid subcategory", () => {
    const baseProduct = { name: "Shirt", category: "Fashion", price: 999, image: "image.jpg" };
    assert.ok(new Product(baseProduct).validateSync().errors.subcategory);
    assert.ok(new Product({ ...baseProduct, subcategory: "Other" }).validateSync().errors.subcategory);
    assert.equal(new Product({ ...baseProduct, subcategory: "Men" }).validateSync(), undefined);
    assert.equal(new Product({ ...baseProduct, category: "Home" }).validateSync(), undefined);
});

test("all seven Footwear combinations reach the matching filter", async () => {
    const groups = {
        Men: ["Shoes", "Running Shoes", "Boots", "Sandals"],
        Women: ["Shoes", "Heels", "Flats"]
    };
    for (const [subcategory, types] of Object.entries(groups)) {
        for (const type of types) {
            const params = new URLSearchParams({ category: "Footwear", subcategory, type });
            assert.equal((await fetch(base + "/browse?" + params)).status, 200);
            assert.equal(lastFilter.category, "Footwear");
            assert.equal(lastFilter.subcategory, subcategory);
            assert.equal(lastFilter.type, type);
        }
    }
});
test("invalid Footwear and cross-category types are rejected", async () => {
    for (const params of [
        { category: "Footwear", subcategory: "Women", type: "Boots" },
        { category: "Footwear", subcategory: "Men", type: "Heels" },
        { category: "Fashion", subcategory: "Men", type: "Shoes" },
        { category: "Footwear", type: "Shoes" }
    ]) {
        assert.equal((await fetch(base + "/browse?" + new URLSearchParams(params))).status, 400);
    }
});
test("Footwear model validates the complete hierarchy", async () => {
    const baseProduct = { name: "Shoes", category: "Footwear", price: 999, image: "image.jpg" };
    await new Product({ ...baseProduct, subcategory: "Women", type: "Flats" }).validate();
    await assert.rejects(new Product(baseProduct).validate());
    await assert.rejects(new Product({ ...baseProduct, subcategory: "Women", type: "Boots" }).validate());
    await assert.rejects(new Product({ ...baseProduct, subcategory: "Men", type: "Heels" }).validate());
});
