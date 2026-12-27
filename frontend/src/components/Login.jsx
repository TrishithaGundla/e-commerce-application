import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import "./login.css";
import { Link } from "react-router-dom";
import { PasswordField } from "./PasswordField";

function Login(){

    const navigate = useNavigate();
    const [formData, setFormData] = useState({
            email: "",
            password: ""
    });
    const { setUser } = useContext(AuthContext);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.id]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await API.post(
                "/auth/login",
                formData
            );

            // Store JWT token
            localStorage.setItem("token", response.data.token);

            // Store user information
            localStorage.setItem(
                "user",
                JSON.stringify(response.data.user)
            );

            setUser(response.data.user);

            alert(response.data.message);

            console.log("Logged in user:", response.data.user);
            localStorage.setItem("token", response.data.token);
            setUser(response.data.user);
            navigate("/");

        } 
        catch (error) {
            console.log("Login Error:", error);
            console.log("Error Response:", error.response?.data);
            console.log("Error Status:", error.response?.status);

            alert(
                error.response?.data?.message ||
                error.message ||
                "Login failed!"
            );
        }
    };

    return <main className="ae-page">
        <section className="ae-panel">
            <div className="ae-brand">ShopEase</div>
            <h1>Welcome back</h1>
            <p className="ae-sub">Sign in to continue shopping.</p>
            <form className="ae-form" onSubmit={handleSubmit}>
                <label className="ae-label" htmlFor="email">Email address
                    <input id="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
                </label>
                <PasswordField id="password" label="Password" value={formData.password} onChange={handleChange} autoComplete="current-password" />
                <div className="ae-options">
                    <label><input type="checkbox" disabled /> Remember me</label>
                    <Link to="/forgot-password">Forgot Password?</Link>
                </div>
                <button className="ae-submit" type="submit">Login</button>
                <button className="ae-provider" type="button" disabled title="Google sign-in is not configured">Continue with Google</button>
            </form>
            <p className="ae-foot">New to ShopEase? <Link to="/signup">Create an account</Link></p>
        </section>
    </main>;
}

export default Login;
