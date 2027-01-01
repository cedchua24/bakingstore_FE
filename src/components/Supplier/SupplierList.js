import React, { useState } from "react";
import { Alert } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import SearchRounded from "@mui/icons-material/SearchRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";

const searchableFields = ["id", "supplier_name", "address", "contact_number", "email"];

export default function SupplierList({ supplierList, onDelete, loading, loadError, onRetry }) {
    const [query, setQuery] = useState("");
    const { pathname } = useLocation();
    const search = query.trim().toLowerCase();
    const results = search
        ? supplierList.filter(supplier => searchableFields.some(field =>
            String(supplier[field] ?? "").toLowerCase().includes(search)
        ))
        : supplierList;

    return (
        <section className="catalog-panel catalog-directory" aria-labelledby="catalog-directory-title">
            <div className="catalog-directory-toolbar">
                <div>
                    <h2 id="catalog-directory-title">Supplier directory</h2>
                    {!loading && !loadError && (
                        <p className="catalog-count" role="status">
                            {search
                                ? `${results.length} of ${supplierList.length} suppliers`
                                : `${supplierList.length} ${supplierList.length === 1 ? "supplier" : "suppliers"}`}
                        </p>
                    )}
                </div>
                <label className="catalog-search">
                    <SearchRounded fontSize="small" aria-hidden="true" />
                    <span className="visually-hidden">Search suppliers</span>
                    <input type="search" placeholder="Search suppliers" value={query} onChange={event => setQuery(event.target.value)} />
                </label>
            </div>

            {loadError && (
                <Alert variant="danger" className="catalog-list-alert">
                    Could not load the supplier directory.{" "}
                    <button type="button" className="btn btn-link alert-link p-0" onClick={onRetry}>Try again</button>
                </Alert>
            )}
            {loading ? (
                <p className="catalog-empty" role="status">Loading suppliers…</p>
            ) : results.length > 0 ? (
                <div className="catalog-table-scroll" role="region" aria-labelledby="catalog-directory-title" tabIndex={0}>
                    <table className="catalog-table" aria-labelledby="catalog-directory-title">
                        <thead>
                            <tr>
                                <th scope="col">Supplier</th>
                                <th scope="col">Address</th>
                                <th scope="col">Contact number</th>
                                <th scope="col">Email</th>
                                <th scope="col" className="catalog-actions-heading">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map(supplier => (
                                <tr key={supplier.id}>
                                    <th scope="row">
                                        <div className="catalog-identity">
                                            <span className="catalog-initial" aria-hidden="true">
                                                {supplier.supplier_name?.trim().charAt(0).toUpperCase() || "–"}
                                            </span>
                                            <div>
                                                <span className="catalog-name">{supplier.supplier_name || "Unnamed supplier"}</span>
                                                <span className="catalog-id">ID {supplier.id}</span>
                                            </div>
                                        </div>
                                    </th>
                                    <td>{supplier.address || "—"}</td>
                                    <td>{supplier.contact_number || "—"}</td>
                                    <td>{supplier.email || "—"}</td>
                                    <td>
                                        <div className="catalog-row-actions">
                                            <Link
                                                className="catalog-button catalog-button-secondary"
                                                to={`/editSupplier/${supplier.id}`}
                                                state={{ from: pathname }}
                                                aria-label={`Edit ${supplier.supplier_name}, supplier ${supplier.id}`}
                                            >
                                                <EditOutlined />
                                                Edit
                                            </Link>
                                            <button
                                                type="button"
                                                className="catalog-button catalog-button-danger"
                                                onClick={() => onDelete(supplier)}
                                                aria-label={`Delete ${supplier.supplier_name}, supplier ${supplier.id}`}
                                            >
                                                <DeleteOutlineRounded />
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : !loadError && (
                <p className="catalog-empty">{search ? "No suppliers match your search." : "No suppliers yet."}</p>
            )}
        </section>
    );
}
