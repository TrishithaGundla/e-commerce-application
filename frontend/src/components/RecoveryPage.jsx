import React, { useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./login.css";

export default function RecoveryPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        try {
            const response = await API.post("/auth/forgot-password", {
                email
            });

            setMessage(response.data.message);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to process your request. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="ae-page">
            <section className="ae-panel">
                <div className="ae-brand">ShopEase</div>

                <h1>Forgot Password?</h1>

                <p className="ae-sub">
                    Enter your registered email address. We will send you a
                    password reset link.
                </p>

                <form className="ae-form" onSubmit={handleSubmit}>
                    <label className="ae-label">
                        Email Address
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            required
                        />
                    </label>

                    <button
                        type="submit"
                        className="ae-submit"
                        disabled={loading}
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>

                    {message && <p role="status">{message}</p>}
                </form>

                <p className="ae-foot">
                    <Link to="/login">Back to Login</Link>
                </p>
            </section>
        </main>
    );
}