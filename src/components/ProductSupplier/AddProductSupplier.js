import React, { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import AddRounded from "@mui/icons-material/AddRounded";
import { formatDecimal } from "../../utils/numberFormat";
import ProductSupplierPicker, { getSupplierLabel } from "./ProductSupplierPicker";
import ProductSupplierService from "./ProductSupplierService";

const getProductLabel = ({ product_name, quantity, weight, variation }) => {
    const name = product_name ?? "";
    if (!(quantity > 0) || weight == null || !variation) return name;

    return `${name} - (${formatDecimal(weight / quantity)}${variation} x ${quantity})`;
};

export default function AddProductSupplier({ suppliers, products, loadingOptions, loadingLinks, onSave }) {
    const [supplier, setSupplier] = useState(null);
    const [product, setProduct] = useState(null);
    const [price, setPrice] = useState(0);
    const [saving, setSaving] = useState(false);
    const [attempted, setAttempted] = useState(false);
    const [notice, setNotice] = useState(null);

    const changeProduct = (option) => {
        setProduct(option);
        setPrice(option?.price ?? 0);
    };

    const saveLink = async (event) => {
        event.preventDefault();
        setAttempted(true);
        setNotice(null);
        if (!supplier || !product || saving || loadingLinks || loadingOptions) return;

        setSaving(true);

        try {
            await ProductSupplierService.sanctum();
            const { data } = await ProductSupplierService.create({
                id: 0,
                supplier_id: supplier.id,
                product_id: product.id,
                supplier_name: supplier.supplier_name,
                product_name: product.product_name,
                price,
                status: 1,
                created_at: "",
                updated_at: "",
            });

            if (String(data.code) !== "200") {
                setNotice({ variant: "warning", text: data.message || "Could not link the product to this supplier." });
                return;
            }

            setSupplier(null);
            changeProduct(null);
            setAttempted(false);
            setNotice({ variant: "success", text: data.message || "Product linked to supplier." });
            onSave();
        } catch (error) {
            setNotice({
                variant: "danger",
                text: error.response?.data?.message || "Could not link the product to this supplier. Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="catalog-panel catalog-add" aria-labelledby="product-supplier-add-title">
            <h2 id="product-supplier-add-title">Link a product to a supplier</h2>
            {notice && <Alert variant={notice.variant} dismissible onClose={() => setNotice(null)}>{notice.text}</Alert>}
            <Form className="product-supplier-add-form catalog-fields" onSubmit={saveLink}>
                <ProductSupplierPicker
                    id="product-supplier-add-supplier"
                    label="Supplier"
                    placeholder="Choose a supplier"
                    options={suppliers}
                    getLabel={getSupplierLabel}
                    value={supplier}
                    onChange={setSupplier}
                    loading={loadingOptions}
                    disabled={saving}
                    error={attempted && !supplier ? "Choose a supplier." : undefined}
                />
                <ProductSupplierPicker
                    id="product-supplier-add-product"
                    label="Product"
                    placeholder="Choose a product"
                    options={products}
                    getLabel={getProductLabel}
                    value={product}
                    onChange={changeProduct}
                    loading={loadingOptions}
                    disabled={saving}
                    error={attempted && !product ? "Choose a product." : undefined}
                />
                <Form.Group controlId="product-supplier-add-price">
                    <Form.Label>Price</Form.Label>
                    <Form.Control type="number" step="any" name="price" value={price} onChange={event => setPrice(event.target.value)} disabled={saving} />
                </Form.Group>
                <button type="submit" className="catalog-button catalog-button-primary" disabled={saving || loadingOptions || loadingLinks}>
                    <AddRounded fontSize="small" aria-hidden="true" />
                    {saving ? "Linking…" : "Link product"}
                </button>
            </Form>
        </section>
    );
}
