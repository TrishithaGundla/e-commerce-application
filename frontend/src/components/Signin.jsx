import React from "react";
import { useState } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";
import "./login.css";
import { Link } from "react-router-dom";
import { PasswordField } from "./PasswordField";
import RegistrationExtras from "./RegistrationExtras";


function Signin(){
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: ""
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.id]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
        const response = await API.post(
            "/auth/register",
            formData
        );

        alert(response.data.message);

        setFormData({
            firstName: "",
            lastName: "",
            email: "",
            password: ""
        });

        navigate("/login");

    } catch (error) {

        alert(
            error.response?.data?.message ||
            "Registration failed!"
        );

    } finally {
        setLoading(false);
    }
};

    return <main className="ae-page">
        <section className="ae-panel">
            <div className="ae-brand">ShopEase</div>
            <h1>Create an account</h1>
            <p className="ae-sub">Join ShopEase to start shopping.</p>
            <form className="ae-form" onSubmit={handleSubmit}>
                <div className="ae-pair">
                    <label className="ae-label" htmlFor="firstName">First name<input id="firstName" autoComplete="given-name" value={formData.firstName} onChange={handleChange} required /></label>
                    <label className="ae-label" htmlFor="lastName">Last name<input id="lastName" autoComplete="family-name" value={formData.lastName} onChange={handleChange} required /></label>
                </div>
                <label className="ae-label" htmlFor="email">Email address<input id="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} required /></label>
                <PasswordField id="password" label="Password" value={formData.password} onChange={handleChange} autoComplete="new-password" />
                <RegistrationExtras />
                <button className="ae-submit" type="submit" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
                <button className="ae-provider" type="button" disabled title="Google sign-in is not configured">Continue with Google</button>
            </form>
            <p className="ae-foot">Already have an account? <Link to="/login">Login</Link></p>
        </section>
    </main>;
}
export default Signin;
