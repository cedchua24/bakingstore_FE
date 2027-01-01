import React from "react";
import { Form } from "react-bootstrap";

export default function BrandNameField({ id, value, onChange, disabled }) {
    return (
        <div className="catalog-fields brand-fields">
            <Form.Group controlId={id}>
                <Form.Label>Brand name</Form.Label>
                <Form.Control
                    name="brand_name"
                    value={value ?? ""}
                    onChange={event => onChange(event.target.value)}
                    placeholder="Enter brand name"
                    disabled={disabled}
                    required
                />
            </Form.Group>
        </div>
    );
}
