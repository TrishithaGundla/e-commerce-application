import React, { useState } from "react";
import { PasswordField } from "./PasswordField";

export default function RegistrationExtras() {
    const [mobile, setMobile] = useState("");
    const [confirm, setConfirm] = useState("");
    return <>
        <label className="ae-label">Mobile number<input type="tel" autoComplete="tel" value={mobile} onChange={e => setMobile(e.target.value)} /></label>
        <PasswordField id="confirmPassword" label="Confirm password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
    </>;
}
