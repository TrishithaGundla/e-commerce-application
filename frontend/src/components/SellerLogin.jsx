import React, { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import { PasswordField } from "./PasswordField";
import "./login.css";

export default function SellerLogin() {
    const navigate = useNavigate();
    const { setUser } = useContext(AuthContext);
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const change = event => setForm({ ...form, [event.target.id]: event.target.value });
    const submit = async event => {
        event.preventDefault();
        setError("");
        setLoading(true);
        try {
            const response = await API.post("/auth/seller/login", form);
            localStorage.setItem("token", response.data.token);
            setUser(response.data.user);
            navigate("/seller/dashboard", { replace: true });
        } catch (failure) {
            setError(failure.response?.data?.message || "Seller login failed.");
        } finally {
            setLoading(false);
        }
    };
    return <main className="ae-page">
        <section className="ae-panel">
            <div className="ae-brand">ShopEase Seller</div>
            <h1>Seller login</h1>
            <p className="ae-sub">Sign in to manage your store.</p>
            <form className="ae-form" onSubmit={submit}>
                <label className="ae-label" htmlFor="email">Email address
                    <input id="email" type="email" value={form.email} onChange={change} required />
                </label>
                <PasswordField id="password" label="Password" value={form.password} onChange={change} autoComplete="current-password" />
                {error && <p role="alert">{error}</p>}
                <button className="ae-submit" type="submit" disabled={loading}>{loading ? "Signing in…" : "Seller login"}</button>
            </form>
            <p className="ae-foot">New seller? <Link to="/seller/register">Register your store</Link></p>
            <p className="ae-foot"><Link to="/login">Customer login</Link></p>
        </section>
    </main>;
}
