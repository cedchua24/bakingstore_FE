import React, { useEffect, useState } from "react";
import { Alert, Form } from "react-bootstrap";
import { Link, useLocation, useParams } from "react-router-dom";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import BrandService from "./BrandService.service";
import BrandNameField from "./BrandNameField";
import "../Catalog/Catalog.css";
import "./Brand.css";

export default function EditBrand() {
    const { id } = useParams();
    const { state } = useLocation();
    const listPath = state?.from === "/brandListV2" ? "/brandListV2" : "/brand";
    const [brand, setBrand] = useState(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        let active = true;
        setBrand(null);
        setNotice(null);

        BrandService.get(id).then(({ data }) => {
            if (active) setBrand(data);
        }).catch(() => {
            if (active) setNotice({ variant: "danger", text: "Could not load this brand." });
        });

        return () => { active = false; };
    }, [id]);

    const saveBrand = async (event) => {
        event.preventDefault();
        setSaving(true);
        setNotice(null);

        try {
            const { data } = await BrandService.update(brand.id, brand);
            setBrand(data);
            setNotice({ variant: "success", text: "Brand updated." });
        } catch (error) {
            setNotice({
                variant: "danger",
                text: error.response?.data?.message || "Could not update the brand. Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="catalog-page catalog-edit brand-edit">
            <Link className="catalog-back" to={listPath}><ArrowBackRounded fontSize="small" aria-hidden="true" /> Brands</Link>
            <section className="catalog-panel" aria-labelledby="brand-edit-title">
                <h1 id="brand-edit-title">Edit brand</h1>
                {notice && <Alert variant={notice.variant}>{notice.text}</Alert>}
                {brand ? (
                    <Form onSubmit={saveBrand}>
                        <BrandNameField
                            id="brand-edit-name"
                            value={brand.brand_name}
                            onChange={name => setBrand(current => ({ ...current, brand_name: name }))}
                            disabled={saving}
                        />
                        <div className="catalog-form-actions">
                            <button type="submit" className="catalog-button catalog-button-primary" disabled={saving}>
                                {saving ? "Saving…" : "Save changes"}
                            </button>
                        </div>
                    </Form>
                ) : !notice && <p role="status">Loading brand…</p>}
            </section>
        </main>
    );
}
