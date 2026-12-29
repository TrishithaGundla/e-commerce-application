import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LayoutDashboard, Users, Store, Package, ShoppingBag,
    Tags, LogOut, ShieldCheck
} from "lucide-react";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import "./adminDashboard.css";

const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR"
}).format(Number(value) || 0);
const date = value => value ? new Date(value).toLocaleDateString("en-IN") : "-";

export default function AdminDashboard() {
    const navigate = useNavigate();
    const { user, logout } = useContext(AuthContext);
    const [section, setSection] = useState("overview");
    const [dashboard, setDashboard] = useState(null);
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [stock, setStock] = useState("");
    const [category, setCategory] = useState("");
    const [selected, setSelected] = useState(null);
    const [editing, setEditing] = useState(null);
    const [categoryName, setCategoryName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = async (key = section, query = search) => {
        setLoading(true); setError("");
        try {
            if (key === "overview") {
                const response = await API.get("/admin/dashboard");
                setDashboard(response.data);
            } else if (key === "customers") {
                const response = await API.get("/admin/customers", { params: { search: query } });
                setRows(response.data.customers);
            } else if (key === "sellers") {
                const response = await API.get("/admin/sellers", { params: { search: query } });
                setRows(response.data.sellers);
            } else if (key === "products") {
                const response = await API.get("/admin/products", {
                    params: { search: query, category, stock }
                });
                setRows(response.data.products);
            } else if (key === "orders") {
                const response = await API.get("/admin/orders", {
                    params: { search: query, status }
                });
                setRows(response.data.orders);
            } else if (key === "categories") {
                const response = await API.get("/admin/categories");
                setRows(response.data.categories);
            }
        } catch (failure) {
            setError(failure.response?.data?.message || "Unable to load data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        API.get("/admin/dashboard")
            .then(response => {
                if (active) setDashboard(response.data);
            })
            .catch(failure => {
                if (active) setError(failure.response?.data?.message || "Unable to load dashboard.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    const changeSection = key => {
        setSection(key); setRows([]); setSelected(null); setEditing(null);
        setSearch(""); setStatus(""); setStock(""); setCategory(""); setNotice(""); setError("");
        load(key, "");
    };

    const viewCustomer = async id => {
        const response = await API.get(`/admin/customers/${id}`);
        setSelected({ type: "customer", ...response.data });
    };
    const viewSeller = async id => {
        const response = await API.get(`/admin/sellers/${id}`);
        setSelected({ type: "seller", ...response.data });
    };
    const toggleStatus = async (kind, id, active) => {
        await API.patch(`/admin/${kind}/${id}/status`, { active });
        setNotice(`${kind === "customers" ? "Customer" : "Seller"} ${active ? "activated" : "deactivated"}.`);
        load(kind, search);
    };
    const deleteProduct = async id => {
        if (!window.confirm("Delete this product?")) return;
        await API.delete(`/admin/products/${id}`);
        setNotice("Product deleted.");
        load("products", search);
    };
    const saveCategory = async event => {
        event.preventDefault();
        try {
            if (editing) {
                await API.put(`/admin/categories/${encodeURIComponent(editing.name)}`, { name: categoryName });
                setNotice("Category updated.");
            } else {
                await API.post("/admin/categories", { name: categoryName });
                setNotice("Category added.");
            }
            setEditing(null); setCategoryName(""); load("categories", "");
        } catch (failure) {
            setError(failure.response?.data?.message || "Could not save category.");
        }
    };
    const deleteCategory = async name => {
        if (!window.confirm(`Delete ${name}?`)) return;
        try {
            await API.delete(`/admin/categories/${encodeURIComponent(name)}`);
            setNotice("Category deleted."); load("categories", "");
        } catch (failure) {
            setError(failure.response?.data?.message || "Could not delete category.");
        }
    };
    const handleLogout = () => { logout(); navigate("/admin/login", { replace: true }); };

    const nav = [
        ["overview", "Overview", LayoutDashboard],
        ["customers", "Customers", Users],
        ["sellers", "Sellers", Store],
        ["products", "Products", Package],
        ["orders", "Orders", ShoppingBag],
        ["categories", "Categories", Tags]
    ];

    return <div className="admin-shell">
        <aside className="admin-sidebar">
            <button className="admin-brand" onClick={() => changeSection("overview")}><ShieldCheck size={25} /> ShopEase Admin</button>
            <nav>{nav.map(([key, label, Icon]) => <button key={key}
                className={section === key ? "active" : ""} onClick={() => changeSection(key)}>
                <Icon size={19} /> {label}
            </button>)}</nav>
            <button className="admin-logout" onClick={handleLogout}><LogOut size={19} /> Logout</button>
        </aside>
        <main className="admin-main">
            <header className="admin-topbar"><strong>{user?.firstName} {user?.lastName}</strong><span>Administrator</span></header>
            {notice && <p className="admin-notice" role="status">{notice}</p>}
            {error && <p className="admin-error" role="alert">{error}</p>}
            {section === "overview" && dashboard && <>
                <h1>Admin Dashboard</h1>
                <div className="admin-stats">{[
                    ["Customers", dashboard.stats.customers],
                    ["Sellers", dashboard.stats.sellers],
                    ["Products", dashboard.stats.products],
                    ["Orders", dashboard.stats.orders]
                ].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
                <section className="admin-panel"><h2>Recent orders</h2>
                    {dashboard.recentOrders.map(order => <div className="admin-list-row" key={order._id}>
                        <strong>{order._id}</strong><span>{order.user?.firstName} {order.user?.lastName}</span>
                        <span>{order.orderStatus}</span><span>{date(order.createdAt)}</span>
                    </div>)}
                </section>
                <section className="admin-panel"><h2>Recently registered users</h2>
                    {dashboard.recentUsers.map(item => <div className="admin-list-row" key={item._id}>
                        <strong>{item.firstName} {item.lastName}</strong><span>{item.email}</span>
                        <span>{item.role}</span><span>{date(item.createdAt)}</span>
                    </div>)}
                </section>
                <section className="admin-panel"><h2>Product statistics</h2>
                    {dashboard.productStats.map(item => <div className="admin-list-row" key={item._id}>
                        <strong>{item._id || "Uncategorized"}</strong><span>{item.count} products</span><span>{item.stock} stock units</span>
                    </div>)}
                </section>
            </>}
            {section !== "overview" && <section className="admin-content">
                <h1>{section[0].toUpperCase() + section.slice(1)}</h1>
                {(section === "customers" || section === "sellers" || section === "products" || section === "orders") &&
                    <div className="admin-filters">
                        <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
                        {section === "orders" && <select value={status} onChange={e => setStatus(e.target.value)}>
                            <option value="">All statuses</option>
                            {["Placed","Confirmed","Packed","Shipped","Out for Delivery","Delivered","Cancelled"].map(v => <option key={v}>{v}</option>)}
                        </select>}
                        {section === "products" && <>
                            <input placeholder="Category" value={category} onChange={e => setCategory(e.target.value)} />
                            <select value={stock} onChange={e => setStock(e.target.value)}>
                                <option value="">All stock</option><option value="out">Out of stock</option>
                                <option value="low">Low stock</option><option value="in">In stock</option>
                            </select>
                        </>}
                        <button onClick={() => load(section, search)}>Search</button>
                    </div>}
                {loading ? <p role="status">Loading…</p> : <>
                    {section === "customers" && <div className="admin-table-scroll"><table>
                        <thead><tr><th>Name</th><th>Email</th><th>Active</th><th>Actions</th></tr></thead>
                        <tbody>{rows.map(row => <tr key={row._id}><td>{row.firstName} {row.lastName}</td><td>{row.email}</td>
                            <td>{row.active === false ? "Deactivated" : "Active"}</td><td>
                                <button onClick={() => viewCustomer(row._id)}>View</button>
                                <button onClick={() => toggleStatus("customers", row._id, row.active === false)}>Toggle status</button>
                            </td></tr>)}</tbody>
                    </table></div>}
                    {section === "sellers" && <div className="admin-table-scroll"><table>
                        <thead><tr><th>Seller</th><th>Store</th><th>Email</th><th>Active</th><th>Actions</th></tr></thead>
                        <tbody>{rows.map(row => <tr key={row._id}><td>{row.firstName} {row.lastName}</td><td>{row.storeName}</td>
                            <td>{row.email}</td><td>{row.active === false ? "Deactivated" : "Active"}</td><td>
                                <button onClick={() => viewSeller(row._id)}>View</button>
                                <button onClick={() => toggleStatus("sellers", row._id, row.active === false)}>Toggle status</button>
                            </td></tr>)}</tbody>
                    </table></div>}
                    {section === "products" && <div className="admin-table-scroll"><table>
                        <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                        <tbody>{rows.map(row => <tr key={row._id}><td>{row.name}</td><td>{row.seller?.storeName || "-"}</td>
                            <td>{row.category}</td><td>{money(row.price)}</td><td>{row.stock}</td><td>
                                <button onClick={() => setEditing(row)}>Edit</button><button onClick={() => deleteProduct(row._id)}>Delete</button>
                            </td></tr>)}</tbody>
                    </table></div>}
                    {section === "orders" && <div className="admin-table-scroll"><table>
                        <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th><th>Date</th><th>Actions</th></tr></thead>
                        <tbody>{rows.map(row => <tr key={row._id}><td>{row._id}</td>
                            <td>{row.user?.firstName} {row.user?.lastName}</td><td>{row.orderStatus}</td>
                            <td>{money(row.totalAmount)}</td><td>{date(row.createdAt)}</td>
                            <td><button onClick={() => setSelected({ type: "order", order: row })}>View</button></td></tr>)}</tbody>
                    </table></div>}
                    {section === "categories" && <>
                        <form className="admin-category-form" onSubmit={saveCategory}>
                            <input value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="Category name" required />
                            <button type="submit">{editing ? "Update" : "Add"}</button>
                            {editing && <button type="button" onClick={() => { setEditing(null); setCategoryName(""); }}>Cancel</button>}
                        </form>
                        <div className="admin-table-scroll"><table><thead><tr><th>Category</th><th>Actions</th></tr></thead>
                            <tbody>{rows.map(row => <tr key={row.name}><td>{row.name}</td><td>
                                <button onClick={() => { setEditing(row); setCategoryName(row.name); }}>Edit</button>
                                <button onClick={() => deleteCategory(row.name)}>Delete</button>
                            </td></tr>)}</tbody>
                        </table></div>
                    </>}
                </>}
            </section>}
            {selected && <div className="admin-modal" onClick={() => setSelected(null)}>
                <section onClick={e => e.stopPropagation()}>
                    <button className="admin-close" onClick={() => setSelected(null)}>Close</button>
                    {selected.type === "customer" && <>
                        <h2>{selected.customer.firstName} {selected.customer.lastName}</h2>
                        <p>{selected.customer.email} · {selected.customer.phone}</p>
                        <h3>Order history</h3>{selected.orders.map(order => <p key={order._id}>{order._id} · {order.orderStatus} · {money(order.totalAmount)}</p>)}
                    </>}
                    {selected.type === "seller" && <>
                        <h2>{selected.seller.storeName}</h2>
                        <p>{selected.seller.firstName} {selected.seller.lastName} · {selected.seller.email}</p>
                        <p>{selected.seller.storeDescription}</p>
                        <h3>Products</h3>{selected.products.map(product => <p key={product._id}>{product.name} · {money(product.price)} · stock {product.stock}</p>)}
                        <h3>Orders</h3>{selected.orders.map(order => <p key={order._id}>{order._id} · {order.orderStatus}</p>)}
                    </>}
                    {selected.type === "order" && <>
                        <h2>Order {selected.order._id}</h2>
                        <p>Customer: {selected.order.user?.firstName} {selected.order.user?.lastName} · {selected.order.user?.email}</p>
                        <p>Status: {selected.order.orderStatus} · Payment: {selected.order.paymentMethod} · {selected.order.paymentStatus}</p>
                        <h3>Items</h3>{selected.order.items.map((item, index) => <p key={index}>{item.name} · qty {item.quantity} · {money(item.price)}</p>)}
                        <h3>Delivery</h3><p>{selected.order.shippingAddress?.fullName}<br />{selected.order.shippingAddress?.house}, {selected.order.shippingAddress?.street}<br />
                            {selected.order.shippingAddress?.city}, {selected.order.shippingAddress?.state} {selected.order.shippingAddress?.postalCode}<br />
                            {selected.order.shippingAddress?.mobile}</p>
                    </>}
                </section>
            </div>}
            {editing && section === "products" && <div className="admin-modal" onClick={() => setEditing(null)}>
                <section onClick={e => e.stopPropagation()}><button className="admin-close" onClick={() => setEditing(null)}>Close</button>
                    <h2>Edit product</h2>
                    <form className="admin-edit-form" onSubmit={async event => {
                        event.preventDefault();
                        try {
                            await API.put(`/admin/products/${editing._id}`, editing);
                            setNotice("Product updated."); setEditing(null); load("products", search);
                        } catch (failure) { setError(failure.response?.data?.message || "Could not update product."); }
                    }}>
                        {["name","description","category","subcategory","type","price","image","stock"].map(field =>
                            <label key={field}>{field}<input value={editing[field] || ""} onChange={e =>
                                setEditing({ ...editing, [field]: e.target.value })} /></label>)}
                        <button type="submit">Save product</button>
                    </form>
                </section>
            </div>}
        </main>
    </div>;
}
