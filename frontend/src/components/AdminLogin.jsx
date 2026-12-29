import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import { PasswordField } from "./PasswordField";
import "./login.css";

export default function AdminLogin() {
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
            const response = await API.post("/auth/admin/login", form);
            localStorage.setItem("token", response.data.token);
            setUser(response.data.user);
            navigate("/admin/dashboard", { replace: true });
        } catch (failure) {
            setError(failure.response?.data?.message || "Admin login failed.");
        } finally {
            setLoading(false);
        }
    };
    return <main className="ae-page">
        <section className="ae-panel">
            <div className="ae-brand">ShopEase Admin</div>
            <h1>Admin login</h1>
            <p className="ae-sub">Secure administration access.</p>
            <form className="ae-form" onSubmit={submit}>
                <label className="ae-label" htmlFor="email">Email address
                    <input id="email" type="email" value={form.email} onChange={change} required />
                </label>
                <PasswordField id="password" label="Password" value={form.password} onChange={change} autoComplete="current-password" />
                {error && <p role="alert">{error}</p>}
                <button className="ae-submit" type="submit" disabled={loading}>{loading ? "Signing in…" : "Admin login"}</button>
            </form>
        </section>
    </main>;
}
