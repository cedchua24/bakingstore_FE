import React from "react";
import { Alert } from "react-bootstrap";

export default function ProductSupplierList({ list, filter, onRetry }) {
    const { rows, supplier, loading, error } = list;
    const count = `${rows.length} ${rows.length === 1 ? "link" : "links"}`;

    return (
        <section className="catalog-panel" aria-labelledby="product-supplier-list-title">
            <div className="catalog-directory-toolbar">
                <div>
                    <h2 id="product-supplier-list-title">Product–supplier links</h2>
                    {!loading && (!error || rows.length > 0) && (
                        <p className="catalog-count" role="status">
                            {supplier ? `${count} for ${supplier.supplier_name}` : count}
                        </p>
                    )}
                </div>
                {filter}
            </div>
            {error && (
                <Alert variant="danger" className="catalog-list-alert">
                    {error.supplier
                        ? `Could not load links for ${error.supplier.supplier_name}.`
                        : "Could not load product–supplier links."}{" "}
                    <button type="button" className="btn btn-link alert-link p-0" onClick={() => onRetry(error.supplier)}>Try again</button>
                </Alert>
            )}
            {loading ? (
                <p className="catalog-empty" role="status">Loading product–supplier links…</p>
            ) : rows.length ? (
                <div className="catalog-table-scroll">
                    <table className="catalog-table product-supplier-table" aria-labelledby="product-supplier-list-title">
                        <thead>
                            <tr>
                                <th scope="col">ID</th>
                                <th scope="col">Supplier</th>
                                <th scope="col">Product</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(({ id, supplier_name, product_name }) => (
                                <tr key={id}>
                                    <td className="product-supplier-id">{id || "—"}</td>
                                    <td>{supplier_name || "—"}</td>
                                    <th scope="row">{product_name || "—"}</th>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : !error && (
                <p className="catalog-empty">
                    {supplier ? "This supplier has no linked products." : "No product–supplier links yet."}
                </p>
            )}
        </section>
    );
}
