import React from "react";
import { Form } from "react-bootstrap";

const fields = [
    { name: "supplier_name", label: "Supplier name", placeholder: "Enter supplier name", type: "text" },
    { name: "address", label: "Address", placeholder: "Enter address", type: "text" },
    { name: "contact_number", label: "Contact number", placeholder: "Enter contact number", type: "tel" },
    { name: "email", label: "Email", placeholder: "Enter email address", type: "email" },
];

export default function SupplierFields({ supplier, onChange, idPrefix, disabled }) {
    return (
        <div className="catalog-fields">
            {fields.map(({ name, label, placeholder, type }) => (
                <Form.Group key={name} controlId={idPrefix + "-" + name}>
                    <Form.Label>{label}</Form.Label>
                    <Form.Control
                        type={type}
                        name={name}
                        placeholder={placeholder}
                        value={supplier[name] ?? ""}
                        onChange={onChange}
                        disabled={disabled}
                    />
                </Form.Group>
            ))}
        </div>
    );
}
