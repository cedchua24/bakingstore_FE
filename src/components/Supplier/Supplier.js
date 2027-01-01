import React, { useCallback, useEffect, useState } from "react";
import WarehouseOutlined from "@mui/icons-material/WarehouseOutlined";
import CatalogDeleteDialog from "../Catalog/CatalogDeleteDialog";
import SupplierService from "./SupplierService.service";
import SupplierList from "./SupplierList";
import AddSupplier from "./AddSupplier";
import "../Catalog/Catalog.css";

export default function Supplier({ showAdd = true }) {
    const [supplierList, setSupplierList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const loadSuppliers = useCallback(async () => {
        setLoading(true);
        setLoadError(false);

        try {
            const { data } = await SupplierService.getAll();
            setSupplierList(data);
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSuppliers();
    }, [loadSuppliers]);

    const saveSupplier = (supplier) => {
        setSupplierList(current => [...current, supplier]);
    };

    const closeDeleteDialog = () => {
        setSelectedSupplier(null);
        setDeleteError("");
    };

    const deleteSupplier = async () => {
        setDeleting(true);
        setDeleteError("");

        try {
            await SupplierService.delete(selectedSupplier.id);
            setSupplierList(current => current.filter(supplier => supplier.id !== selectedSupplier.id));
            closeDeleteDialog();
        } catch {
            setDeleteError("Could not delete the supplier. Please try again.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <main className="catalog-page">
            <header className="catalog-heading">
                <span className="catalog-heading-icon"><WarehouseOutlined aria-hidden="true" /></span>
                <div>
                    <h1>Suppliers</h1>
                    <p>Manage supplier records and contact details.</p>
                </div>
            </header>

            {showAdd && <AddSupplier onSaveSupplierData={saveSupplier} loading={loading} />}
            <SupplierList
                supplierList={supplierList}
                onDelete={setSelectedSupplier}
                loading={loading}
                loadError={loadError}
                onRetry={loadSuppliers}
            />

            {selectedSupplier && (
                <CatalogDeleteDialog
                    recordType="supplier"
                    recordName={selectedSupplier.supplier_name || `supplier ${selectedSupplier.id}`}
                    deleting={deleting}
                    error={deleteError}
                    onCancel={closeDeleteDialog}
                    onConfirm={deleteSupplier}
                />
            )}
        </main>
    );
}
