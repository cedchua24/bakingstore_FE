import React from "react";
import { Alert, Modal } from "react-bootstrap";

export default function CatalogDeleteDialog({ recordType, recordName, deleting, error, onCancel, onConfirm }) {
    return (
        <Modal
            className="catalog-dialog"
            show
            centered
            onHide={deleting ? undefined : onCancel}
            aria-labelledby="catalog-delete-title"
        >
            <Modal.Header closeButton={!deleting}>
                <Modal.Title id="catalog-delete-title" as="h2">Delete {recordType}?</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>Remove <strong>{recordName}</strong> from the {recordType} list?</p>
                {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
            </Modal.Body>
            <Modal.Footer>
                <button type="button" className="catalog-button catalog-button-secondary" onClick={onCancel} disabled={deleting} autoFocus>
                    Cancel
                </button>
                <button type="button" className="catalog-button catalog-button-delete" onClick={onConfirm} disabled={deleting}>
                    {deleting ? "Deleting…" : `Delete ${recordType}`}
                </button>
            </Modal.Footer>
        </Modal>
    );
}
