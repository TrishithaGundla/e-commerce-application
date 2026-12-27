import React, {
    createContext,
    useState
} from "react";

export const AuthContext = createContext();

function getSavedUser() {
    try {
        return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
        localStorage.removeItem("user");
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUserState] = useState(getSavedUser);

    // Keep React state and localStorage synchronized
    const setUser = (newUser) => {
        setUserState(newUser);

        if (newUser) {
            localStorage.setItem("user", JSON.stringify(newUser));
        } else {
            localStorage.removeItem("user");
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setUserState(null);
    };

    return (
        <AuthContext.Provider
            value={{ user, setUser, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}