import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Alert, Form } from "react-bootstrap";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import SupplierService from "./SupplierService.service";
import SupplierFields from "./SupplierFields";
import "../Catalog/Catalog.css";

export default function EditSupplier() {
    const { id } = useParams();
    const { state } = useLocation();
    const directoryPath = state?.from === "/supplierListV2" ? "/supplierListV2" : "/supplier";
    const [supplier, setSupplier] = useState(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        let active = true;
        setSupplier(null);
        setNotice(null);

        SupplierService.get(id).then(({ data }) => {
            if (active) setSupplier(data);
        }).catch(() => {
            if (active) setNotice({ variant: "danger", text: "Could not load this supplier." });
        });

        return () => { active = false; };
    }, [id]);

    const changeInput = ({ target: { name, value } }) => {
        setSupplier(current => ({ ...current, [name]: value }));
    };

    const saveSupplier = async (event) => {
        event.preventDefault();
        setSaving(true);
        setNotice(null);

        try {
            const { data } = await SupplierService.update(supplier.id, supplier);
            setSupplier(data);
            setNotice({ variant: "success", text: "Supplier updated." });
        } catch (error) {
            setNotice({
                variant: "danger",
                text: error.response?.data?.message || "Could not update the supplier. Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="catalog-page catalog-edit">
            <Link className="catalog-back" to={directoryPath}><ArrowBackRounded fontSize="small" /> Suppliers</Link>
            <section className="catalog-panel" aria-labelledby="catalog-edit-title">
                <h1 id="catalog-edit-title">Edit supplier</h1>
                {notice && <Alert variant={notice.variant}>{notice.text}</Alert>}
                {supplier ? (
                    <Form noValidate onSubmit={saveSupplier}>
                        <SupplierFields supplier={supplier} onChange={changeInput} idPrefix="catalog-edit" disabled={saving} />
                        <div className="catalog-form-actions">
                            <button type="submit" className="catalog-button catalog-button-primary" disabled={saving}>
                                {saving ? "Saving…" : "Save changes"}
                            </button>
                        </div>
                    </Form>
                ) : !notice && <p role="status">Loading supplier…</p>}
            </section>
        </main>
    );
}
