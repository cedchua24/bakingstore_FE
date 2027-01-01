import React, { useState } from "react";
import { Alert } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import SearchRounded from "@mui/icons-material/SearchRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";

export default function BrandList({ brands, loading, loadError, onRetry, onDelete }) {
    const [query, setQuery] = useState("");
    const { pathname } = useLocation();
    const search = query.trim().toLowerCase();
    const results = search
        ? brands.filter(({ id, brand_name }) => String(id).includes(search) || brand_name?.toLowerCase().includes(search))
        : brands;

    return (
        <section className="catalog-panel brand-directory" aria-labelledby="brand-list-title">
            <div className="catalog-directory-toolbar">
                <div>
                    <h2 id="brand-list-title">Brand list</h2>
                    {!loading && !loadError && (
                        <p className="catalog-count" role="status">
                            {search ? `${results.length} of ${brands.length} brands` : `${brands.length} ${brands.length === 1 ? "brand" : "brands"}`}
                        </p>
                    )}
                </div>
                <label className="catalog-search">
                    <SearchRounded fontSize="small" aria-hidden="true" />
                    <span className="visually-hidden">Search brands</span>
                    <input type="search" placeholder="Search by name or ID" value={query} onChange={event => setQuery(event.target.value)} />
                </label>
            </div>
            {loadError && (
                <Alert variant="danger" className="catalog-list-alert">
                    Could not load brands.{" "}
                    <button type="button" className="btn btn-link alert-link p-0" onClick={onRetry}>Try again</button>
                </Alert>
            )}
            {loading ? (
                <p className="catalog-empty" role="status">Loading brands…</p>
            ) : results.length ? (
                <div className="catalog-table-scroll">
                    <table className="catalog-table" aria-labelledby="brand-list-title">
                        <thead>
                            <tr>
                                <th scope="col">Brand</th>
                                <th scope="col" className="catalog-actions-heading">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map(brand => {
                                const name = brand.brand_name || "Unnamed brand";

                                return (
                                    <tr key={brand.id}>
                                        <th scope="row">
                                            <div className="catalog-identity">
                                                <span className="catalog-initial" aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "–"}</span>
                                                <div>
                                                    <span className="catalog-name">{name}</span>
                                                    <span className="catalog-id">ID {brand.id}</span>
                                                </div>
                                            </div>
                                        </th>
                                        <td>
                                            <div className="catalog-row-actions">
                                                <Link
                                                    className="catalog-button catalog-button-secondary"
                                                    to={`/editBrand/${brand.id}`}
                                                    state={{ from: pathname }}
                                                    aria-label={`Edit ${name}, brand ${brand.id}`}
                                                >
                                                    <EditOutlined />
                                                    <span>Edit</span>
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="catalog-button catalog-button-danger"
                                                    onClick={() => onDelete(brand)}
                                                    aria-label={`Delete ${name}, brand ${brand.id}`}
                                                >
                                                    <DeleteOutlineRounded />
                                                    <span>Delete</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : !loadError && (
                <p className="catalog-empty">{search ? "No brands match your search." : "No brands yet."}</p>
            )}
        </section>
    );
}
