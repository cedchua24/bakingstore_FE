import React, { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import AddRounded from "@mui/icons-material/AddRounded";
import BrandService from "./BrandService.service";
import BrandNameField from "./BrandNameField";

export default function AddBrand({ loading, onSave }) {
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const saveBrand = async (event) => {
        event.preventDefault();
        if (loading || saving) return;

        setSaving(true);
        setNotice(null);

        try {
            await BrandService.sanctum();
            const { data } = await BrandService.create({ brand_name: name });
            onSave(data);
            setName("");
            setNotice({ variant: "success", text: "Brand added." });
        } catch (error) {
            setNotice({
                variant: "danger",
                text: error.response?.data?.message || "Could not add the brand. Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="catalog-panel catalog-add" aria-labelledby="brand-add-title">
            <h2 id="brand-add-title">Add a brand</h2>
            {notice && <Alert variant={notice.variant} dismissible onClose={() => setNotice(null)}>{notice.text}</Alert>}
            <Form onSubmit={saveBrand} className="brand-add-form">
                <BrandNameField id="brand-add-name" value={name} onChange={setName} disabled={saving} />
                <button type="submit" className="catalog-button catalog-button-primary" disabled={saving || loading}>
                    <AddRounded fontSize="small" aria-hidden="true" />
                    {saving ? "Adding…" : "Add brand"}
                </button>
            </Form>
        </section>
    );
}
