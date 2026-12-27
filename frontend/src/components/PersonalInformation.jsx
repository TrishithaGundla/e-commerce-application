
import React, { useState } from "react";

export default function PersonalInformation({ profile, onSave }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState({});
    const [picture, setPicture] = useState("");

    const start = () => {
        setDraft({
            firstName: profile.firstName || "",
            lastName: profile.lastName || "",
            profilePicture: profile.profilePicture || ""
        });
        setPicture("");
        setEditing(true);
    };

    const selectPicture = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (
            !file.type.startsWith("image/") ||
            file.size > 5 * 1024 * 1024
        ) {
            setPicture("Choose an image smaller than 5 MB.");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setDraft(value => ({
                ...value,
                profilePicture: reader.result
            }));
            setPicture("");
        };

        reader.readAsDataURL(file);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const saved = await onSave(draft);

        if (saved) {
            setEditing(false);
        }
    };

    return (
        <section className="sp-card">
            <div className="sp-heading">
                <div>
                    <h2>Personal information</h2>
                    <p>Manage your name and profile picture.</p>
                </div>

                {!editing && (
                    <button
                        className="sp-secondary"
                        onClick={start}
                    >
                        Edit
                    </button>
                )}
            </div>

            {editing ? (
                <form onSubmit={handleSubmit}>
                    <label>
                        First name
                        <input
                            required
                            value={draft.firstName}
                            onChange={e =>
                                setDraft({
                                    ...draft,
                                    firstName: e.target.value
                                })
                            }
                        />
                    </label>

                    <label>
                        Last name
                        <input
                            required
                            value={draft.lastName}
                            onChange={e =>
                                setDraft({
                                    ...draft,
                                    lastName: e.target.value
                                })
                            }
                        />
                    </label>

                    <label>
                        Profile picture
                        <input
                            type="file"
                            accept="image/*"
                            onChange={selectPicture}
                        />
                    </label>

                    {picture && (
                        <p role="alert">{picture}</p>
                    )}

                    {draft.profilePicture && (
                        <>
                            <img
                                className="sp-preview"
                                src={draft.profilePicture}
                                alt="Profile preview"
                            />

                            <button
                                type="button"
                                className="sp-secondary"
                                onClick={() =>
                                    setDraft({
                                        ...draft,
                                        profilePicture: ""
                                    })
                                }
                            >
                                Remove picture
                            </button>
                        </>
                    )}

                    <div className="sp-actions">
                        <button className="sp-primary" type="submit">
                            Save
                        </button>

                        <button
                            type="button"
                            className="sp-secondary"
                            onClick={() => setEditing(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            ) : (
                <dl className="sp-details">
                    <div>
                        <dt>First name</dt>
                        <dd>{profile.firstName || "—"}</dd>
                    </div>

                    <div>
                        <dt>Last name</dt>
                        <dd>{profile.lastName || "—"}</dd>
                    </div>

                    <div>
                        <dt>Registered email</dt>
                        <dd>{profile.email || "—"}</dd>
                    </div>
                </dl>
            )}
        </section>
    );
}
