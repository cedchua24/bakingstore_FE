import React, { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import AddRounded from "@mui/icons-material/AddRounded";
import SupplierService from "./SupplierService.service";
import SupplierFields from "./SupplierFields";

const emptySupplier = {
    id: 0,
    supplier_name: "",
    address: "",
    contact_number: "",
    email: "",
    created_at: "",
    updated_at: "",
};

export default function AddSupplier({ onSaveSupplierData, loading }) {
    const [supplier, setSupplier] = useState(emptySupplier);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const changeInput = ({ target: { name, value } }) => {
        setSupplier(current => ({ ...current, [name]: value }));
    };

    const saveSupplier = async (event) => {
        event.preventDefault();
        setSaving(true);
        setNotice(null);

        try {
            await SupplierService.sanctum();
            const { data } = await SupplierService.create(supplier);
            onSaveSupplierData(data);
            setSupplier(emptySupplier);
            setNotice({ variant: "success", text: "Supplier added." });
        } catch (error) {
            setNotice({
                variant: "danger",
                text: error.response?.data?.message || "Could not add the supplier. Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="catalog-panel catalog-add" aria-labelledby="catalog-add-title">
            <h2 id="catalog-add-title">Add a supplier</h2>
            {notice && (
                <Alert variant={notice.variant} dismissible onClose={() => setNotice(null)}>
                    {notice.text}
                </Alert>
            )}
            <Form noValidate onSubmit={saveSupplier} className="catalog-add-form">
                <SupplierFields supplier={supplier} onChange={changeInput} idPrefix="catalog-add" disabled={saving} />
                <button type="submit" className="catalog-button catalog-button-primary" disabled={saving || loading}>
                    <AddRounded fontSize="small" />
                    {saving ? "Adding…" : "Add supplier"}
                </button>
            </Form>
        </section>
    );
}
