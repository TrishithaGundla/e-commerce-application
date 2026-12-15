
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";


import Home from "./components/Home";
import Login from "./components/Login";
import Signin from "./components/Signin";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signin />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
