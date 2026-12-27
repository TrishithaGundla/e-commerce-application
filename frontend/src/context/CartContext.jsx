
import React, {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { AuthContext } from "./AuthContext";

const CartContext = createContext();

const stockLimit = (item) =>
    Math.max(0, Math.floor(Number(item.stock) || 0));

// Generate a unique storage key for each account
const getCartKey = (user) => {
    const userId = user?._id || user?.id || user?.email;

    return userId
        ? `cart_user_${encodeURIComponent(String(userId))}`
        : "cart_guest";
};

const readCart = (key) => {
    try {
        const data = JSON.parse(localStorage.getItem(key)) || [];

        if (!Array.isArray(data)) return [];

        return data.map(item => ({
            ...item,
            quantity: Math.max(
                1,
                Math.min(
                    Math.floor(Number(item.quantity) || 1),
                    stockLimit(item)
                )
            ),
            selected: item.selected ?? true
        }));
    } catch {
        return [];
    }
};

export function CartProvider({ children }) {
    const { user } = useContext(AuthContext);

    const storageKey = getCartKey(user);

    const [storedCart, setStoredCart] = useState(() => ({
        owner: storageKey,
        items: readCart(storageKey)
    }));

    // Load the correct cart when the account changes
    useEffect(() => {
        setStoredCart({
            owner: storageKey,
            items: readCart(storageKey)
        });
    }, [storageKey]);

    // Save only the current user's cart
    useEffect(() => {
        if (storedCart.owner !== storageKey) return;

        localStorage.setItem(
            storageKey,
            JSON.stringify(storedCart.items)
        );
    }, [storedCart, storageKey]);

    // Hide old account's data during account switching
    const cart = storedCart.owner === storageKey
        ? storedCart.items
        : [];

    const updateCart = (callback) => {
        setStoredCart(previous => ({
            owner: storageKey,
            items: callback(
                previous.owner === storageKey
                    ? previous.items
                    : []
            )
        }));
    };

    const addToCart = (product, quantity = 1) => {
        const count = Number(quantity);

        if (
            !Number.isInteger(count) ||
            count < 1 ||
            !stockLimit(product)
        ) {
            return false;
        }

        const existing = cart.find(
            item => item._id === product._id
        );

        if (
            (existing?.quantity || 0) + count >
            stockLimit(product)
        ) {
            return false;
        }

        updateCart(previous => {
            const current = previous.find(
                item => item._id === product._id
            );

            if (current) {
                return previous.map(item =>
                    item._id === product._id
                        ? {
                            ...item,
                            ...product,
                            quantity: current.quantity + count,
                            selected: current.selected
                        }
                        : item
                );
            }

            return [
                ...previous,
                {
                    ...product,
                    quantity: count,
                    selected: true
                }
            ];
        });

        return true;
    };

    const updateQuantity = (id, quantity) => {
        const count = Number(quantity);

        if (!Number.isInteger(count) || count < 1) return;

        updateCart(previous =>
            previous.map(item =>
                item._id === id
                    ? {
                        ...item,
                        quantity: Math.min(
                            count,
                            Math.max(1, stockLimit(item))
                        )
                    }
                    : item
            )
        );
    };

    const removeFromCart = (id) => {
        updateCart(previous =>
            previous.filter(item => item._id !== id)
        );
    };

    const toggleSelection = (id) => {
        updateCart(previous =>
            previous.map(item =>
                item._id === id
                    ? {
                        ...item,
                        selected: !item.selected
                    }
                    : item
            )
        );
    };

    // Remove only selected products after successful order placement
    const clearSelectedItems = () => {
        updateCart(previous =>
            previous.filter(item => !item.selected)
        );
    };

    return (
        <CartContext.Provider
            value={{
                cart,
                addToCart,
                updateQuantity,
                removeFromCart,
                toggleSelection,
                clearSelectedItems
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);
