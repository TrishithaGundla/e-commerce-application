import React, {
    useContext,
    useState,
    useEffect
} from "react";

import { useNavigate } from "react-router-dom";

import {
    ArrowLeft, User, UserRound, MapPin, Phone,
    Package, Heart, ShoppingCart, LogOut
} from "lucide-react";

import { AuthContext } from "../context/AuthContext";
import API from "../services/api";

import PersonalInformation from "./PersonalInformation";
import ContactInformation from "./ContactInformation";
import AddressManagement from "./AddressManagement";

import "./profile.css";

const sections = [
    ["overview", "Profile overview", User],
    ["personal", "Personal information", UserRound],
    ["addresses", "Manage addresses", MapPin],
    ["contact", "Contact information", Phone]
];

function Profile() {
    const { user, setUser, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const [section, setSection] = useState("overview");
    const [profile, setProfile] = useState(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        const fetchProfile = async () => {
            try {
                const response = await API.get("/auth/profile");

                setProfile(response.data.profile);
                setUser({
                    ...user,
                    ...response.data.profile
                });

            } catch (error) {
                console.error("Profile fetch error:", error);

                setNotice(
                    error.response?.data?.message ||
                    "Unable to load your profile."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [user?.id]);

    const save = async (changes) => {
        try {
            const response = await API.put("/auth/profile", changes);

            const updatedProfile = response.data.profile;

            setProfile(updatedProfile);

            setUser({
                ...user,
                ...updatedProfile
            });

            setNotice("Your changes have been saved successfully.");

            return true;

        } catch (error) {
            console.error("Profile update error:", error);

            setNotice(
                error.response?.data?.message ||
                "Unable to save changes. Please try again."
            );

            return false;
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/", { replace: true });
    };

    if (!user) {
        return (
            <div className="sp-page">
                <button
                    className="sp-primary"
                    onClick={() => navigate("/login", { replace: true })}
                >
                    Go to login
                </button>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="sp-page">
                <p>Loading your profile...</p>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="sp-page">
                <p>{notice || "Unable to load profile."}</p>
                <button
                    className="sp-secondary"
                    onClick={() => window.location.reload()}
                >
                    Try again
                </button>
            </div>
        );
    }

    return (
        <main className="sp-page">
            <div className="sp-wrap">

                <button
                    className="sp-back"
                    onClick={() => navigate("/")}
                >
                    <ArrowLeft size={18} /> Back to home
                </button>

                <header className="sp-title">
                    <p>ShopEase account</p>
                    <h1>My profile</h1>
                </header>

                <div className="sp-layout">

                    <aside className="sp-sidebar">

                        <div className="sp-identity">
                            <div className="sp-avatar">
                                {profile.profilePicture ? (
                                    <img
                                        src={profile.profilePicture}
                                        alt="Profile"
                                    />
                                ) : (
                                    <User size={28} />
                                )}
                            </div>

                            <div>
                                <strong>
                                    {[profile.firstName, profile.lastName]
                                        .filter(Boolean)
                                        .join(" ") || "Your profile"}
                                </strong>
                                <small>ShopEase member</small>
                            </div>
                        </div>

                        <nav aria-label="Profile sections">

                            {sections.map(([key, label, Icon]) => (
                                <button
                                    key={key}
                                    className={
                                        section === key ? "sp-active" : ""
                                    }
                                    onClick={() => {
                                        setSection(key);
                                        setNotice("");
                                    }}
                                >
                                    <Icon size={19} />
                                    {label}
                                </button>
                            ))}

                            <button
                                className={
                                    section === "orders" ? "sp-active" : ""
                                }
                                onClick={() => {
                                    setSection("orders");
                                    setNotice("");
                                }}
                            >
                                <Package size={19} />
                                My orders
                            </button>

                            <button onClick={() => navigate("/wishlist")}>
                                <Heart size={19} />
                                My wishlist
                            </button>

                            <button onClick={() => navigate("/cart")}>
                                <ShoppingCart size={19} />
                                My cart
                            </button>

                            <button
                                className="logout-btn"
                                onClick={handleLogout}
                            >
                                <LogOut size={18} />
                                Logout
                            </button>

                        </nav>
                    </aside>

                    <div className="sp-content">

                        {notice && (
                            <p className="sp-notice" role="status">
                                {notice}
                            </p>
                        )}

                        {section === "overview" && (
                            <section className="sp-card">
                                <div className="sp-heading">
                                    <div>
                                        <h2>Profile overview</h2>
                                        <p>
                                            Review your account details and
                                            delivery information.
                                        </p>
                                    </div>
                                </div>

                                <div className="sp-overview">
                                    {[
                                        ["personal", "Personal information", "Name and profile picture"],
                                        ["addresses", "Manage addresses", "Delivery locations"],
                                        ["contact", "Contact information", "Email and phone numbers"]
                                    ].map(([key, title, detail]) => (
                                        <button
                                            key={key}
                                            className="sp-tile"
                                            onClick={() => {
                                                setSection(key);
                                                setNotice("");
                                            }}
                                        >
                                            <strong>{title}</strong>
                                            <small>{detail}</small>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        {section === "personal" && (
                            <PersonalInformation
                                profile={profile}
                                onSave={save}
                            />
                        )}

                        {section === "contact" && (
                            <ContactInformation
                                profile={profile}
                                onSave={save}
                            />
                        )}

                        {section === "addresses" && (
                            <AddressManagement
                                addresses={profile.addresses || []}
                                onChange={addresses =>
                                    save({ addresses })
                                }
                            />
                        )}

                        {section === "orders" && (
                            <section className="sp-card">
                                <h2>My orders</h2>
                                <p>Order history is not available yet.</p>
                            </section>
                        )}

                    </div>
                </div>
            </div>
        </main>
    );
}

export default Profile;