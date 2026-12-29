import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LayoutDashboard, PackagePlus, Package, ShoppingBag,
    UserRound, LogOut, Store
} from "lucide-react";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import DashboardOverview from "./SellerDashboard/DashboardOverview";
import ProductEditor from "./SellerDashboard/ProductEditor";
import "./SellerDashboard/sellerDashboardPage.css";

const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR"
}).format(Number(value) || 0);

export default function SellerDashboard() {
    const navigate = useNavigate();
    const { user, setUser, logout } = useContext(AuthContext);
    const [section, setSection] = useState("overview");
    const [data, setData] = useState({ products: [], orders: [], profile: null });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [profileDraft, setProfileDraft] = useState({});

    const refresh = async () => {
        const response = await API.get("/seller/dashboard");
        setData(response.data);
        setProfileDraft(response.data.profile || {});
        setError("");
    };

    useEffect(() => {
        let active = true;
        API.get("/seller/dashboard")
            .then(response => {
                if (!active) return;
                setData(response.data);
                setProfileDraft(response.data.profile || {});
                setError("");
            })
            .catch(failure => {
                if (active) setError(failure.response?.data?.message || "Unable to load seller dashboard.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    const saveProduct = async draft => {
        setSaving(true);
        setNotice("");
        try {
            if (editing) {
                await API.put(`/seller/products/${editing._id}`, draft);
                setNotice("Product updated.");
            } else {
                await API.post("/seller/products", draft);
                setNotice("Product added.");
            }
            setEditing(null);
            await refresh();
        } catch (failure) {
            throw new Error(
                failure.response?.data?.message || "Could not save product.",
                { cause: failure }
            );
        } finally {
            setSaving(false);
        }
    };

    const uploadImage = async file => {
        const form = new FormData();
        form.append("image", file);
        const response = await API.post("/seller/upload-image", form);
        return response.data.image;
    };

    const deleteProduct = async product => {
        if (!window.confirm(`Delete ${product.name}?`)) return;
        try {
            await API.delete(`/seller/products/${product._id}`);
            setNotice("Product deleted.");
            await refresh();
        } catch (failure) {
            setError(failure.response?.data?.message || "Could not delete product.");
        }
    };

    const saveProfile = async event => {
        event.preventDefault();
        setSaving(true);
        setNotice("");
        try {
            const response = await API.put("/auth/seller/profile", profileDraft);
            setData(old => ({ ...old, profile: response.data.profile }));
            setProfileDraft(response.data.profile);
            setUser({ ...user, ...response.data.profile });
            setNotice("Seller profile updated.");
        } catch (failure) {
            setError(failure.response?.data?.message || "Could not update profile.");
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/seller/login", { replace: true });
    };

    const nav = [
        ["overview", "Overview", LayoutDashboard],
        ["add", "Add Product", PackagePlus],
        ["products", "Manage Products", Package],
        ["orders", "Seller Orders", ShoppingBag],
        ["profile", "Seller Profile", UserRound]
    ];

    return <div className="seller-shell">
        <aside className="seller-sidebar">
            <button className="seller-brand" onClick={() => setSection("overview")}><Store size={25} /> ShopEase Seller</button>
            <nav>{nav.map(([key, label, Icon]) => <button key={key}
                className={section === key ? "active" : ""} onClick={() => {
                    setSection(key); setEditing(null); setNotice(""); setError("");
                }}><Icon size={19} /> {label}</button>)}</nav>
            <button className="seller-logout" onClick={handleLogout}><LogOut size={19} /> Logout</button>
        </aside>
        <main className="seller-main">
            <header className="seller-topbar">
                <div><strong>{data.profile?.storeName || user?.storeName || "Your store"}</strong>
                    <span>{data.profile?.firstName || user?.firstName} {data.profile?.lastName || user?.lastName}</span></div>
            </header>
            {notice && <p className="seller-notice" role="status">{notice}</p>}
            {error && <p className="seller-error" role="alert">{error}</p>}
            {loading ? <p role="status">Loading seller dashboard…</p> : <>
                {section === "overview" && <DashboardOverview
                    products={data.products} orders={data.orders} />}
                {section === "add" && <section className="seller-page-section">
                    <h1>Add Product</h1>
                    <ProductEditor onSave={saveProduct} onUploadImage={uploadImage} saving={saving} />
                </section>}
                {section === "products" && <section className="seller-page-section">
                    <h1>Manage Products</h1>
                    {editing ? <ProductEditor product={editing} onSave={saveProduct}
                        onCancel={() => setEditing(null)} onUploadImage={uploadImage} saving={saving} /> :
                        data.products.length ? <div className="seller-table-scroll"><table className="seller-products-table">
                            <thead><tr><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                            <tbody>{data.products.map(product => <tr key={product._id}>
                                <td><img src={product.image} alt="" /></td><td>{product.name}</td><td>{product.category}</td>
                                <td>{money(product.price)}</td><td>{product.stock}</td>
                                <td><button onClick={() => setEditing(product)}>Edit</button>
                                    <button className="danger" onClick={() => deleteProduct(product)}>Delete</button></td>
                            </tr>)}</tbody>
                        </table></div> : <p>No products listed yet.</p>}
                </section>}
                {section === "orders" && <section className="seller-page-section">
                    <h1>Seller Orders</h1>
                    {data.orders.length ? <div className="seller-table-scroll"><table className="seller-orders-table">
                        <thead><tr><th>Order ID</th><th>Products</th><th>Quantities</th><th>Status</th><th>Date</th><th>Delivery</th></tr></thead>
                        <tbody>{data.orders.map(order => <tr key={order._id}>
                            <td>{order._id}</td>
                            <td>{order.items.map(item => item.name).join(", ")}</td>
                            <td>{order.items.map(item => `${item.name}: ${item.quantity}`).join(", ")}</td>
                            <td>{order.orderStatus}</td>
                            <td>{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
                            <td>{order.shippingAddress?.fullName}<br />{order.shippingAddress?.house}, {order.shippingAddress?.street}<br />
                                {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}<br />
                                Mobile: {order.shippingAddress?.mobile}</td>
                        </tr>)}</tbody>
                    </table></div> : <p>No orders contain your products yet.</p>}
                </section>}
                {section === "profile" && <section className="seller-page-section">
                    <h1>Seller Profile</h1>
                    <form className="seller-profile-form" onSubmit={saveProfile}>
                        <label>First name<input value={profileDraft.firstName || ""} onChange={e =>
                            setProfileDraft({ ...profileDraft, firstName: e.target.value })} required /></label>
                        <label>Last name<input value={profileDraft.lastName || ""} onChange={e =>
                            setProfileDraft({ ...profileDraft, lastName: e.target.value })} required /></label>
                        <label>Store name<input value={profileDraft.storeName || ""} onChange={e =>
                            setProfileDraft({ ...profileDraft, storeName: e.target.value })} required /></label>
                        <label>Store description<textarea value={profileDraft.storeDescription || ""} onChange={e =>
                            setProfileDraft({ ...profileDraft, storeDescription: e.target.value })} required /></label>
                        <label>Phone number<input type="tel" value={profileDraft.phone || ""} onChange={e =>
                            setProfileDraft({ ...profileDraft, phone: e.target.value })} required /></label>
                        <label>Email<input value={profileDraft.email || ""} disabled /></label>
                        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
                    </form>
                </section>}
            </>}
        </main>
    </div>;
}
