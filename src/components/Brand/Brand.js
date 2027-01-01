import React, { useCallback, useEffect, useState } from "react";
import LocalOfferOutlined from "@mui/icons-material/LocalOfferOutlined";
import CatalogDeleteDialog from "../Catalog/CatalogDeleteDialog";
import BrandService from "./BrandService.service";
import BrandList from "./BrandList";
import AddBrand from "./AddBrand";
import "../Catalog/Catalog.css";
import "./Brand.css";

export default function Brand({ showAdd = true }) {
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [selectedBrand, setSelectedBrand] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const loadBrands = useCallback(async () => {
        setLoading(true);
        setLoadError(false);

        try {
            const { data } = await BrandService.getAll();
            setBrands(data);
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBrands();
    }, [loadBrands]);

    const closeDeleteDialog = () => {
        setSelectedBrand(null);
        setDeleteError("");
    };

    const deleteBrand = async () => {
        setDeleting(true);
        setDeleteError("");

        try {
            await BrandService.delete(selectedBrand.id);
            setBrands(current => current.filter(brand => brand.id !== selectedBrand.id));
            closeDeleteDialog();
        } catch {
            setDeleteError("Could not delete the brand. Please try again.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <main className="catalog-page brand-page">
            <header className="catalog-heading">
                <span className="catalog-heading-icon"><LocalOfferOutlined aria-hidden="true" /></span>
                <h1>Brands</h1>
            </header>

            {showAdd && (
                <AddBrand loading={loading} onSave={brand => setBrands(current => [...current, brand])} />
            )}
            <BrandList brands={brands} loading={loading} loadError={loadError} onRetry={loadBrands} onDelete={setSelectedBrand} />

            {selectedBrand && (
                <CatalogDeleteDialog
                    recordType="brand"
                    recordName={selectedBrand.brand_name || `brand ${selectedBrand.id}`}
                    deleting={deleting}
                    error={deleteError}
                    onCancel={closeDeleteDialog}
                    onConfirm={deleteBrand}
                />
            )}
        </main>
    );
}
