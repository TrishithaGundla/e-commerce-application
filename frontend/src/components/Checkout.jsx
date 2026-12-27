
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Banknote } from "lucide-react";
import { useCart } from "../context/CartContext";
import API from "../services/api";
import AddressForm from "./AddressForm";
import "./checkout.css";

const steps = [
    "Delivery Address",
    "Order Review",
    "Payment Method",
    "Order Confirmation"
];

const addressId = address =>
    String(address.id || address._id || "");

const money = value =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(value);

function AddressText({ address }) {
    return (
        <div className="checkout-address-text">
            <strong>{address.fullName}</strong>
            <span>{address.house}, {address.street}</span>
            {address.landmark && <span>{address.landmark}</span>}
            <span>
                {address.city}, {address.state} {address.postalCode}
            </span>
            <span>{address.country}</span>
            <span>Mobile: {address.mobile}</span>
        </div>
    );
}

export default function Checkout() {
    const navigate = useNavigate();

    const { cart, clearSelectedItems } = useCart();

    const items = cart.filter(item => item.selected);
    const hasItems = items.length > 0;

    const subtotal = items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    const count = items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const deliveryCharge = subtotal > 999 ? 0 : 50;
    const totalAmount = subtotal + deliveryCharge;

    const [step, setStep] = useState(0);
    const [addresses, setAddresses] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [editing, setEditing] = useState(null);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [retry, setRetry] = useState(0);
    const [notice, setNotice] = useState("");

    const selectedAddress = addresses.find(
        address => addressId(address) === selectedId
    );

    useEffect(() => {
        if (!hasItems) {
            setLoaded(true);
            return;
        }

        const controller = new AbortController();

        setLoaded(false);
        setLoadFailed(false);
        setError("");

        API.get("/auth/profile", {
            signal: controller.signal
        })
            .then(response => {
                if (controller.signal.aborted) return;

                const saved = response.data.profile.addresses || [];

                setAddresses(saved);

                const initial =
                    saved.find(address => address.isDefault) ||
                    saved[0];

                setSelectedId(initial ? addressId(initial) : "");
                setLoaded(true);
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError(
                        "Could not load saved addresses. Sign in or try again."
                    );

                    setLoadFailed(true);
                    setLoaded(true);
                }
            });

        return () => controller.abort();

    }, [hasItems, retry]);

    const saveAddresses = async updated => {
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const response = await API.put("/auth/profile", {
                addresses: updated
            });

            const saved = response.data.profile.addresses || [];

            setAddresses(saved);
            setNotice("Delivery address saved.");

            return saved;

        } catch {
            setError("Could not save the address. Please try again.");
            return null;

        } finally {
            setSaving(false);
        }
    };

    const saveAddress = async draft => {
        const id = editing === "new"
            ? crypto.randomUUID()
            : editing;

        const updated = editing === "new"
            ? [
                ...addresses,
                {
                    ...draft,
                    id,
                    isDefault: addresses.length === 0
                }
            ]
            : addresses.map(address =>
                addressId(address) === id
                    ? { ...address, ...draft }
                    : address
            );

        if (await saveAddresses(updated)) {
            setSelectedId(id);
            setEditing(null);
        }
    };

    const setDefault = async id => {
        await saveAddresses(
            addresses.map(address => ({
                ...address,
                isDefault: addressId(address) === id
            }))
        );
    };

    // Place Cash on Delivery order
    const handlePlaceOrder = async () => {
        if (placingOrder) return;

        if (!selectedAddress) {
            setError("Please select a delivery address.");
            setStep(0);
            return;
        }

        if (!items.length) {
            setError("Your cart has no selected products.");
            return;
        }

        setPlacingOrder(true);
        setError("");
        setNotice("");

        try {
            const orderData = {
                items: items.map(item => ({
                    product: item._id,
                    quantity: item.quantity
                })),

                shippingAddress: selectedAddress,

                paymentMethod: "COD"
            };

            const response = await API.post(
                "/orders",
                orderData
            );

            if (!response.data.success || !response.data.order) {
                throw new Error(
                    response.data.message || "Order creation failed."
                );
            }

            const order = response.data.order;

            // Clear selected items only after successful order creation
            clearSelectedItems();

            // Navigate to order confirmation
            navigate(`/order-confirmation/${order._id}`, {
                state: { order }
            });

        } catch (err) {
            console.error(
                "Order placement error:",
                err.response?.data || err
            );

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to place your order. Please try again."
            );

        } finally {
            setPlacingOrder(false);
        }
    };

    return (
        <main className="checkout-page">
            <div className="checkout-wrap">

                <Link className="checkout-back" to="/cart">
                    Back to cart
                </Link>

                <h1>Checkout</h1>

                {!hasItems ? (
                    <section className="checkout-panel">
                        <h2>No items selected</h2>
                        <p>
                            Select products in your cart before checking out.
                        </p>
                        <Link to="/cart">Go to cart</Link>
                    </section>
                ) : (
                    <>
                        <ol className="checkout-progress">
                            {steps.map((label, index) => (
                                <li
                                    key={label}
                                    className={index <= step ? "reached" : ""}
                                    aria-current={
                                        index === step ? "step" : undefined
                                    }
                                >
                                    <span>
                                        {index < step
                                            ? <Check size={16} />
                                            : index + 1}
                                    </span>
                                    {label}
                                </li>
                            ))}
                        </ol>

                        <div className="checkout-layout">

                            <section className="checkout-panel">

                                {error && (
                                    <p className="checkout-error" role="alert">
                                        {error}

                                        {loadFailed && (
                                            <>
                                                <Link
                                                    to="/login"
                                                    state={{
                                                        returnTo: "/checkout"
                                                    }}
                                                >
                                                    Login
                                                </Link>

                                                <button
                                                    onClick={() =>
                                                        setRetry(value => value + 1)
                                                    }
                                                >
                                                    Retry
                                                </button>
                                            </>
                                        )}
                                    </p>
                                )}

                                {notice && (
                                    <p role="status">{notice}</p>
                                )}

                                {/* STEP 1: DELIVERY ADDRESS */}
                                {step === 0 && (
                                    <>
                                        <h2>Delivery Address</h2>

                                        <p>
                                            Select a saved address or add a new one.
                                        </p>

                                        {!loaded ? (
                                            <p role="status">
                                                Loading addresses…
                                            </p>
                                        ) : (
                                            <>
                                                {editing ? (
                                                    <AddressForm
                                                        address={
                                                            editing === "new"
                                                                ? undefined
                                                                : addresses.find(
                                                                    a =>
                                                                        addressId(a) === editing
                                                                )
                                                        }
                                                        saving={saving}
                                                        onSave={saveAddress}
                                                        onCancel={() =>
                                                            setEditing(null)
                                                        }
                                                    />
                                                ) : (
                                                    <>
                                                        <div className="checkout-address-list">
                                                            {addresses.map(address => {
                                                                const id = addressId(address);

                                                                return (
                                                                    <article
                                                                        key={id}
                                                                        className={
                                                                            "checkout-address " +
                                                                            (
                                                                                selectedId === id
                                                                                    ? "selected"
                                                                                    : ""
                                                                            )
                                                                        }
                                                                    >
                                                                        <label>
                                                                            <input
                                                                                type="radio"
                                                                                name="delivery"
                                                                                checked={
                                                                                    selectedId === id
                                                                                }
                                                                                onChange={() =>
                                                                                    setSelectedId(id)
                                                                                }
                                                                            />

                                                                            <span>
                                                                                {address.type || "Address"}

                                                                                {address.isDefault && (
                                                                                    <small>
                                                                                        Default
                                                                                    </small>
                                                                                )}
                                                                            </span>
                                                                        </label>

                                                                        <AddressText
                                                                            address={address}
                                                                        />

                                                                        <div className="checkout-actions">
                                                                            <button
                                                                                disabled={saving}
                                                                                onClick={() =>
                                                                                    setEditing(id)
                                                                                }
                                                                            >
                                                                                Edit
                                                                            </button>

                                                                            {!address.isDefault && (
                                                                                <button
                                                                                    disabled={saving}
                                                                                    onClick={() =>
                                                                                        setDefault(id)
                                                                                    }
                                                                                >
                                                                                    Set default
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </article>
                                                                );
                                                            })}
                                                        </div>

                                                        {!loadFailed && (
                                                            <button
                                                                className="checkout-secondary"
                                                                disabled={saving}
                                                                onClick={() => {
                                                                    setError("");
                                                                    setNotice("");
                                                                    setEditing("new");
                                                                }}
                                                            >
                                                                Add address
                                                            </button>
                                                        )}

                                                        <div className="checkout-actions">
                                                            <button
                                                                className="checkout-primary"
                                                                disabled={
                                                                    !selectedAddress ||
                                                                    saving ||
                                                                    loadFailed
                                                                }
                                                                onClick={() => {
                                                                    setStep(1);
                                                                    setNotice("");
                                                                    setError("");
                                                                }}
                                                            >
                                                                Review order
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </>
                                )}

                                {/* STEP 2: ORDER REVIEW */}
                                {step === 1 && (
                                    <>
                                        <h2>Order Review</h2>

                                        {selectedAddress && (
                                            <>
                                                <h3>Deliver to</h3>
                                                <AddressText
                                                    address={selectedAddress}
                                                />
                                            </>
                                        )}

                                        <button
                                            className="checkout-secondary"
                                            onClick={() => setStep(0)}
                                        >
                                            Change address
                                        </button>

                                        <h3>Items</h3>

                                        {items.map(item => (
                                            <div
                                                className="checkout-item"
                                                key={item._id}
                                            >
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                />

                                                <div>
                                                    <strong>{item.name}</strong>

                                                    <p>
                                                        Qty: {item.quantity} ·{" "}
                                                        {money(Number(item.price))} each
                                                    </p>
                                                </div>

                                                <strong>
                                                    {money(
                                                        Number(item.price) *
                                                        item.quantity
                                                    )}
                                                </strong>
                                            </div>
                                        ))}

                                        <div className="checkout-actions">
                                            <button
                                                className="checkout-primary"
                                                onClick={() => {
                                                    setStep(2);
                                                    setError("");
                                                }}
                                            >
                                                Choose payment
                                            </button>
                                        </div>
                                    </>
                                )}

                                {/* STEP 3: PAYMENT METHOD */}
                                {step === 2 && (
                                    <>
                                        <h2>Payment Method</h2>

                                        <div className="checkout-method checkout-method-selected">
                                            <Banknote
                                                size={21}
                                                aria-hidden="true"
                                            />

                                            <div>
                                                <strong>Cash on Delivery</strong>
                                                <p>
                                                    Pay when your order is delivered.
                                                </p>
                                            </div>
                                        </div>

                                        <p>
                                            Your payment will be collected when
                                            your order arrives.
                                        </p>

                                        <div className="checkout-actions">
                                            <button
                                                className="checkout-secondary"
                                                disabled={placingOrder}
                                                onClick={() => setStep(1)}
                                            >
                                                Back to review
                                            </button>

                                            <button
                                                className="checkout-primary"
                                                disabled={
                                                    placingOrder ||
                                                    !selectedAddress ||
                                                    !items.length
                                                }
                                                onClick={handlePlaceOrder}
                                            >
                                                {placingOrder
                                                    ? "Placing order..."
                                                    : "Place order"}
                                            </button>
                                        </div>
                                    </>
                                )}

                            </section>

                            {/* ORDER SUMMARY */}
                            <aside className="checkout-panel checkout-summary">

                                <h2>Order Summary</h2>

                                <div>
                                    <span>Items</span>
                                    <strong>{count}</strong>
                                </div>

                                <div>
                                    <span>Subtotal</span>
                                    <strong>{money(subtotal)}</strong>
                                </div>

                                <div>
                                    <span>Delivery</span>
                                    <strong>
                                        {deliveryCharge === 0
                                            ? "Free"
                                            : money(deliveryCharge)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Discount</span>
                                    <strong>{money(0)}</strong>
                                </div>

                                <div className="checkout-total">
                                    <span>Total</span>
                                    <strong>{money(totalAmount)}</strong>
                                </div>

                                <p>
                                    Payment method: Cash on Delivery
                                </p>

                            </aside>

                        </div>
                    </>
                )}

            </div>
        </main>
    );
}
