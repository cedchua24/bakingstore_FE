import React from "react";
import { Form } from "react-bootstrap";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

export const getSupplierLabel = option => option.supplier_name ?? "";

export default function ProductSupplierPicker({
    id, label, placeholder, options, getLabel, value, onChange, disabled, loading, error,
}) {
    return (
        <Form.Group controlId={id} className="product-supplier-picker">
            <Form.Label id={id + "-label"}>{label}</Form.Label>
            <Autocomplete
                id={id}
                size="small"
                options={options}
                value={value}
                onChange={(_, option) => onChange(option)}
                getOptionLabel={getLabel}
                getOptionKey={option => option.id}
                isOptionEqualToValue={(option, selected) => option.id === selected.id}
                disabled={disabled}
                loading={loading}
                renderInput={params => (
                    <TextField {...params} placeholder={placeholder} error={Boolean(error)} helperText={error} />
                )}
            />
        </Form.Group>
    );
}
