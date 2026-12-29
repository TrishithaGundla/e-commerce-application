const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/user");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Category = require("../models/Category");
const adminRoutes = require("../routes/adminRoutes");
const authRoutes = require("../routes/authRoutes");

process.env.JWT_SECRET = "admin-test-secret";
const ids = {
    admin: "0123456789abcdef01234567",
    customer: "0123456789abcdef01234568",
    seller: "0123456789abcdef01234569"
};
const users = {
    [ids.admin]: { _id: ids.admin, role: "admin", active: true, firstName: "Admin" },
    [ids.customer]: { _id: ids.customer, role: "customer", active: true, firstName: "Customer" },
    [ids.seller]: { _id: ids.seller, role: "seller", active: true, firstName: "Seller" }
};
const originals = {
    findById: User.findById,
    findOne: User.findOne,
    find: User.find,
    countDocuments: User.countDocuments,
    findOneAndUpdate: User.findOneAndUpdate,
    productFind: Product.find,
    productCount: Product.countDocuments,
    productAggregate: Product.aggregate,
    productExists: Product.exists,
    productUpdate: Product.updateMany,
    productFindByIdAndUpdate: Product.findByIdAndUpdate,
    productFindByIdAndDelete: Product.findByIdAndDelete,
    orderFind: Order.find,
    orderCount: Order.countDocuments,
    categoryFind: Category.find,
    categoryDelete: Category.deleteOne
};
let adminServer, authServer, adminBase, authBase;

const query = (value, methods = ["select", "sort", "limit", "lean", "populate"]) => {
    const result = {
        select() { return result; },
        sort() { return result; },
        limit() { return result; },
        populate() { return result; },
        lean() { return Promise.resolve(value); }
    };
    return result;
};

before(async () => {
    User.findById = async id => users[id] || null;
    User.countDocuments = async () => 2;
    User.find = () => query([{ _id: ids.customer, role: "customer", firstName: "Customer" }]);
    User.findOneAndUpdate = () => ({ select: async () => ({ _id: ids.customer, active: false }) });
    Product.countDocuments = async () => 3;
    Product.aggregate = async () => [{ _id: "Home", count: 3, stock: 9 }];
    Product.find = () => query([{ _id: "0123456789abcdef01234570", name: "Lamp", category: "Home", stock: 2 }], ["populate", "sort", "lean"]);
    Product.exists = async () => false;
    Product.updateMany = async () => ({ modifiedCount: 1 });
    Product.findByIdAndUpdate = async () => ({ _id: "0123456789abcdef01234570", name: "Updated" });
    Product.findByIdAndDelete = async () => ({ _id: "0123456789abcdef01234570" });
    Order.countDocuments = async () => 4;
    Order.find = () => query([{
        _id: "0123456789abcdef01234571",
        orderStatus: "Placed",
        user: { firstName: "Customer", email: "customer@example.com" },
        items: [{ name: "Lamp", quantity: 1, price: 25 }]
    }], ["populate", "sort", "lean"]);
    Category.find = () => query([{ name: "Home" }]);
    Category.deleteOne = async () => ({ deletedCount: 1 });

    const adminApp = express();
    adminApp.use(express.json());
    adminApp.use("/api/admin", adminRoutes);
    adminServer = adminApp.listen(0, "127.0.0.1");
    await new Promise(resolve => adminServer.once("listening", resolve));
    adminBase = `http://127.0.0.1:${adminServer.address().port}/api/admin`;

    const authApp = express();
    authApp.use(express.json());
    authApp.use("/api/auth", authRoutes);
    authServer = authApp.listen(0, "127.0.0.1");
    await new Promise(resolve => authServer.once("listening", resolve));
    authBase = `http://127.0.0.1:${authServer.address().port}/api/auth`;
});

after(async () => {
    Object.assign(User, {
        findById: originals.findById,
        findOne: originals.findOne,
        find: originals.find,
        countDocuments: originals.countDocuments,
        findOneAndUpdate: originals.findOneAndUpdate
    });
    Object.assign(Product, {
        find: originals.productFind,
        countDocuments: originals.productCount,
        aggregate: originals.productAggregate,
        exists: originals.productExists,
        updateMany: originals.productUpdate,
        findByIdAndUpdate: originals.productFindByIdAndUpdate,
        findByIdAndDelete: originals.productFindByIdAndDelete
    });
    Object.assign(Order, { find: originals.orderFind, countDocuments: originals.orderCount });
    Object.assign(Category, { find: originals.categoryFind, deleteOne: originals.categoryDelete });
    if (adminServer) await new Promise(resolve => adminServer.close(resolve));
    if (authServer) await new Promise(resolve => authServer.close(resolve));
});

const token = role => jwt.sign({ userId: ids[role] }, process.env.JWT_SECRET);
const request = (url, options = {}) => fetch(url, options);

test("admin dashboard is protected and customer/seller roles are rejected", async () => {
    assert.equal((await request(adminBase + "/dashboard")).status, 401);
    assert.equal((await request(adminBase + "/dashboard", {
        headers: { Authorization: "Bearer " + token("customer") }
    })).status, 403);
    assert.equal((await request(adminBase + "/dashboard", {
        headers: { Authorization: "Bearer " + token("seller") }
    })).status, 403);
    const response = await request(adminBase + "/dashboard", {
        headers: { Authorization: "Bearer " + token("admin") }
    });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.stats.customers, 2);
    assert.equal(data.productStats[0]._id, "Home");
});

test("customer management, product edit and category delete are available to admin", async () => {
    const headers = { Authorization: "Bearer " + token("admin") };
    assert.equal((await request(adminBase + "/customers", { headers })).status, 200);
    assert.equal((await request(adminBase + "/customers/" + ids.customer + "/status", {
        method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ active: false })
    })).status, 200);
    assert.equal((await request(adminBase + "/products/" + ids.customer, {
        method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Updated" })
    })).status, 200);
    assert.equal((await request(adminBase + "/categories/Home", {
        method: "DELETE", headers
    })).status, 200);
});

test("admin login succeeds and customer login rejects an admin account", async () => {
    const password = "admin-password-123";
    const hash = await bcrypt.hash(password, 10);
    User.findOne = async () => ({
        _id: ids.admin,
        firstName: "Admin",
        lastName: "User",
        email: "admin@example.com",
        password: hash,
        role: "admin",
        active: true
    });
    const adminResponse = await request(authBase + "/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@example.com", password })
    });
    assert.equal(adminResponse.status, 200);
    assert.equal((await adminResponse.json()).user.role, "admin");
    const customerResponse = await request(authBase + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@example.com", password })
    });
    assert.equal(customerResponse.status, 403);
});
