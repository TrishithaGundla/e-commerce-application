import React from "react";
import { useState } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";
import './signin.css';
import loginPhoto from '../assets/login-photo.png';

function Signin(){
    const navigate = useNavigate();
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

        navigate("/");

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

        } 
        catch (error) {
            console.log("Registration Error:", error);
            console.log("Error Response:", error.response?.data);
            console.log("Error Status:", error.response?.status);

            alert(
                error.response?.data?.message ||
                error.message ||
                "Registration failed!"
            );
        }
    };

    return(
        <div className="signinBox">
            <div className="photo">
                <img src={loginPhoto}></img>
            </div>
            <div className="credentials">
                <div className="message">
                    <h1 id="welcome-msg">Welcome to ShopEase</h1>
                    <h2 id="shop-msg">Shop Smarter Today</h2>
                </div>
                <form onSubmit={handleSubmit}>
                <input id="firstName" type="text" placeholder="First Name" value={formData.firstName} onChange={handleChange} required ></input>
                <input id="lastName" type="text" placeholder="Last Name" value={formData.lastName} onChange={handleChange} required></input>
                <input id="email" type="text" placeholder="Email" value={formData.email} onChange={handleChange} required></input>
                <input id="password" type="password" placeholder="Password" value={formData.password} onChange={handleChange} required></input>
                <div className="checkbox">
                    <input type="checkbox"></input>
                    <h5 id="remember-me">Remember Me</h5>
                    <h5 id="forgot-pass">Forgot Password?</h5>
                </div>
                <button>Sign in</button>
                </form>
            </div>
        </div>
    );
}
export default Signin;