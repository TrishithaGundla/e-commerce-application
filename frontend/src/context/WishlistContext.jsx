import React, {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { AuthContext } from "./AuthContext";

const WishlistContext = createContext();

const getWishlistKey = (user) => {
    const userId = user?._id || user?.id || user?.email;

    return userId
        ? `wishlist_user_${encodeURIComponent(String(userId))}`
        : "wishlist_guest";
};

const readWishlist = (key) => {
    try {
        const data = JSON.parse(localStorage.getItem(key)) || [];

        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
};

export function WishlistProvider({ children }) {
    const { user } = useContext(AuthContext);

    const storageKey = getWishlistKey(user);

    const [storedWishlist, setStoredWishlist] = useState(() => ({
        owner: storageKey,
        items: readWishlist(storageKey)
    }));

    // Load the correct wishlist when the account changes
    useEffect(() => {
        setStoredWishlist({
            owner: storageKey,
            items: readWishlist(storageKey)
        });
    }, [storageKey]);

    // Save only data belonging to the active account
    useEffect(() => {
        if (storedWishlist.owner !== storageKey) return;

        localStorage.setItem(
            storageKey,
            JSON.stringify(storedWishlist.items)
        );
    }, [storedWishlist, storageKey]);

    const wishlist = storedWishlist.owner === storageKey
        ? storedWishlist.items
        : [];

    const updateWishlist = (callback) => {
        setStoredWishlist(previous => ({
            owner: storageKey,
            items: callback(
                previous.owner === storageKey
                    ? previous.items
                    : []
            )
        }));
    };

    const addToWishlist = (product) => {
        if (
            wishlist.some(item => item._id === product._id)
        ) {
            return false;
        }

        updateWishlist(previous => {
            if (
                previous.some(item => item._id === product._id)
            ) {
                return previous;
            }

            return [...previous, product];
        });

        return true;
    };

    const removeFromWishlist = (id) => {
        updateWishlist(previous =>
            previous.filter(item => item._id !== id)
        );
    };

    return (
        <WishlistContext.Provider
            value={{
                wishlist,
                addToWishlist,
                removeFromWishlist
            }}
        >
            {children}
        </WishlistContext.Provider>
    );
}

export const useWishlist = () => useContext(WishlistContext);