import React, { useCallback, useEffect, useState } from "react";
import { Alert, Form } from "react-bootstrap";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import SearchRounded from "@mui/icons-material/SearchRounded";
import ProductService from "../Product/ProductService.service";
import SupplierService from "../Supplier/SupplierService.service";
import AddProductSupplier from "./AddProductSupplier";
import ProductSupplierList from "./ProductSupplierList";
import ProductSupplierPicker, { getSupplierLabel } from "./ProductSupplierPicker";
import ProductSupplierService from "./ProductSupplierService";
import "../Catalog/Catalog.css";
import "./ProductSupplier.css";

export default function ProductSupplier({ showAdd = true }) {
    const [list, setList] = useState({ rows: [], supplier: null, loading: true, error: null });
    const [options, setOptions] = useState({ suppliers: [], products: [], loading: true, failed: false });
    const [selected, setSelected] = useState(null);

    const loadOptions = useCallback(async () => {
        setOptions(current => ({ ...current, loading: true, failed: false }));

        try {
            const [suppliers, products] = await Promise.all([
                SupplierService.getAll(),
                showAdd ? ProductService.fetchProductEnabled() : null,
            ]);
            setOptions({ suppliers: suppliers.data, products: products?.data ?? [], loading: false, failed: false });
        } catch {
            setOptions(current => ({ ...current, loading: false, failed: true }));
        }
    }, [showAdd]);

    const loadLinks = useCallback(async (supplier = null) => {
        setList(current => ({ ...current, loading: true, error: null }));

        try {
            const { data } = supplier
                ? await ProductSupplierService.fetchProductSupplierById(supplier.id)
                : await ProductSupplierService.getAll();
            setList({ rows: data, supplier, loading: false, error: null });
        } catch {
            setList(current => ({ ...current, loading: false, error: { supplier } }));
        }
    }, []);

    useEffect(() => {
        loadOptions();
        loadLinks();
    }, [loadOptions, loadLinks]);

    const applyFilter = (event) => {
        event.preventDefault();
        if (selected && !list.loading) loadLinks(selected);
    };

    const clearFilter = () => {
        setSelected(null);
        loadLinks();
    };

    const filter = !showAdd && (
        <Form className="product-supplier-filter catalog-fields" onSubmit={applyFilter}>
            <ProductSupplierPicker
                id="product-supplier-filter"
                label="Filter by supplier"
                placeholder="Choose a supplier"
                options={options.suppliers}
                getLabel={getSupplierLabel}
                value={selected}
                onChange={setSelected}
                loading={options.loading}
                disabled={list.loading}
            />
            <div className="product-supplier-filter-actions">
                <button type="submit" className="catalog-button catalog-button-primary" disabled={!selected || list.loading}>
                    <SearchRounded fontSize="small" aria-hidden="true" />
                    {list.loading && selected ? "Searching…" : "Search"}
                </button>
                {list.supplier && (
                    <button type="button" className="catalog-button catalog-button-secondary" disabled={list.loading} onClick={clearFilter}>
                        Clear filter
                    </button>
                )}
            </div>
        </Form>
    );

    return (
        <main className="catalog-page product-supplier-page">
            <header className="catalog-heading">
                <span className="catalog-heading-icon"><Inventory2Outlined aria-hidden="true" /></span>
                <h1>Product suppliers</h1>
            </header>
            {options.failed && (
                <Alert variant="danger" className="mb-0">
                    {showAdd ? "Could not load product and supplier choices." : "Could not load supplier choices."}{" "}
                    <button type="button" className="btn btn-link alert-link p-0" onClick={loadOptions}>Try again</button>
                </Alert>
            )}
            {showAdd && (
                <AddProductSupplier
                    suppliers={options.suppliers}
                    products={options.products}
                    loadingOptions={options.loading}
                    loadingLinks={list.loading}
                    onSave={loadLinks}
                />
            )}
            <ProductSupplierList list={list} filter={filter} onRetry={loadLinks} />
        </main>
    );
}
