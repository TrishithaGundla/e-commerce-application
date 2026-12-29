import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { PasswordField } from "./PasswordField";
import "./login.css";

const empty = {
    firstName: "", lastName: "", email: "", password: "",
    confirmPassword: "", storeName: "", storeDescription: "", phone: ""
};

export default function SellerRegistration() {
    const navigate = useNavigate();
    const [form, setForm] = useState(empty);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const change = event => setForm({ ...form, [event.target.id]: event.target.value });
    const submit = async event => {
        event.preventDefault();
        setError("");
        if (!Object.values(form).every(value => String(value).trim())) {
            setError("Please fill every seller registration field.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError("Enter a valid email address.");
            return;
        }
        if (form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }
        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        const digits = form.phone.replace(/[^0-9]/g, "");
        if (digits.length < 7 || digits.length > 15) {
            setError("Enter a phone number containing 7 to 15 digits.");
            return;
        }
        setLoading(true);
        try {
            await API.post("/auth/seller/register", form);
            navigate("/seller/login", { replace: true });
        } catch (failure) {
            setError(failure.response?.data?.message || "Seller registration failed.");
        } finally {
            setLoading(false);
        }
    };
    return <main className="ae-page">
        <section className="ae-panel" style={{ width: "min(100%, 620px)" }}>
            <div className="ae-brand">ShopEase Seller</div>
            <h1>Register your store</h1>
            <p className="ae-sub">Create a seller account to list and manage products.</p>
            <form className="ae-form" onSubmit={submit}>
                <div className="ae-pair">
                    <label className="ae-label" htmlFor="firstName">First name
                        <input id="firstName" value={form.firstName} onChange={change} required />
                    </label>
                    <label className="ae-label" htmlFor="lastName">Last name
                        <input id="lastName" value={form.lastName} onChange={change} required />
                    </label>
                </div>
                <label className="ae-label" htmlFor="email">Email address
                    <input id="email" type="email" value={form.email} onChange={change} required />
                </label>
                <PasswordField id="password" label="Password" value={form.password} onChange={change} autoComplete="new-password" />
                <PasswordField id="confirmPassword" label="Confirm password" value={form.confirmPassword} onChange={change} autoComplete="new-password" />
                <label className="ae-label" htmlFor="storeName">Store name
                    <input id="storeName" value={form.storeName} onChange={change} required />
                </label>
                <label className="ae-label" htmlFor="storeDescription">Store description
                    <textarea id="storeDescription" value={form.storeDescription} onChange={change} required />
                </label>
                <label className="ae-label" htmlFor="phone">Phone number
                    <input id="phone" type="tel" value={form.phone} onChange={change} required />
                </label>
                {error && <p role="alert">{error}</p>}
                <button className="ae-submit" type="submit" disabled={loading}>{loading ? "Creating seller…" : "Create seller account"}</button>
            </form>
            <p className="ae-foot">Already a seller? <Link to="/seller/login">Seller login</Link></p>
            <p className="ae-foot"><Link to="/signup">Customer registration</Link></p>
        </section>
    </main>;
}
