import React, {useState} from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import './login.css';

function Login(){

    const navigate = useNavigate();
    const [formData, setFormData] = useState({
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

        navigate("/");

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

            alert(response.data.message);

            console.log("Logged in user:", response.data.user);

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

    return(
        <div className="login-container">
            <h1 className="welcome-msg">Welcome to ShopEase</h1>
            <form onSubmit={handleSubmit}>
                <input id="email" type="text" placeholder="email" value={formData.email} onChange={handleChange} required></input>
                <input id="password" type="password" placeholder="password" value={formData.password} onChange={handleChange} required></input>
                <h5 id="forgor-pass">Forgot Password?</h5>
                <div className="btn">
                <button type="submit">Login</button>
                </div>
                <h5 id="signup">
                    Don't have an account?{" "}
                    <span onClick={() => navigate("/signup")}>Sign up</span>
                </h5>
            </form>
        </div>
    );
}

export default Login;