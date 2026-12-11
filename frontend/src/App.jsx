
import { useEffect, useState } from "react";
import API from "./services/api";

function App() {
    const [message, setMessage] = useState("Connecting...");
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/")
            .then((response) => {
                setMessage(response.data.message);
            })
            .catch((error) => {
                console.error(error);
                setError("Backend connection failed!");
            });
    }, []);

    return (
        <div>
            <h1>E-Commerce Application</h1>

            {error ? (
                <p>{error}</p>
            ) : (
                <p>{message}</p>
            )}
        </div>
    );
}

export default App;
