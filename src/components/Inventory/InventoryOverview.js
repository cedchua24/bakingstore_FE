import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
    DialogTitle, FormControl, InputAdornment, InputLabel, MenuItem, Select, Tab, Tabs, TextField,
} from "@mui/material";
import { Link, useSearchParams } from "react-router-dom";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import AddTaskOutlinedIcon from "@mui/icons-material/AddTaskOutlined";
import InventoryService from "./InventoryService";
import "./InventoryOverview.css";
import "./InventoryMovements.css";

const number = (value, digits = 0) => Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
});
const money = (value) => `₱${number(value, 2)}`;
const dateTime = (value) => value ? new Date(value).toLocaleString() : "—";
const dateOnly = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
}) : "Any date";
const localDate = (value = new Date()) => {
    const offset = value.getTimezoneOffset();
    return new Date(value.getTime() - (offset * 60 * 1000)).toISOString().slice(0, 10);
};
const pluralUnit = (unit, quantity) => {
    const label = unit || "pack";
    if (Math.abs(Number(quantity)) === 1) return label;
    if (/box$/i.test(label)) return `${label}es`;
    if (/s$/i.test(label)) return label;
    return `${label}s`;
};
const movementEquivalent = (row) => {
    const change = Number(row.quantity_change_pc || 0);
    const sign = change < 0 ? "−" : change > 0 ? "+" : "";
    const pieces = Math.abs(change);
    const perPack = Math.max(Number(row.pieces_per_pack || 1), 1);
    if (perPack === 1) return `${sign}${number(pieces)} pieces`;
    const packs = Math.floor(pieces / perPack);
    const loose = pieces % perPack;
    if (!packs) return `${sign}${number(loose)} pcs`;
    if (!loose) return `${sign}${number(packs)} ${pluralUnit(row.packaging, packs)}`;
    return `${sign}(${number(packs)} ${pluralUnit(row.packaging, packs)} + ${number(loose)} pcs)`;
};
const fullPackLabel = (quantityPc, piecesPerPack, packaging) => {
    const perPack = Math.max(Number(piecesPerPack || 1), 1);
    if (perPack <= 1) return null;
    const packs = Math.floor(Math.max(Number(quantityPc || 0), 0) / perPack);
    return `${number(packs)} ${pluralUnit(packaging, packs)}`;
};
const movementBalanceLabel = (row) => {
    const perPack = Math.max(Number(row.pieces_per_pack || 1), 1);
    if (perPack <= 1) return null;
    const beforePacks = Math.floor(Math.max(Number(row.quantity_before_pc || 0), 0) / perPack);
    const afterPacks = Math.floor(Math.max(Number(row.quantity_after_pc || 0), 0) / perPack);
    return `${number(beforePacks)} → ${number(afterPacks)} ${pluralUnit(row.packaging, afterPacks)}`;
};
const movementTypeLabel = (type) => String(type || "Movement")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
const movementActionDetail = (row) => {
    const reason = String(row.reason || "").toLowerCase();
    if (reason.includes("cancel") || reason.includes("removed from order")) return "Product Cancelled";
    if (reason.includes("order line edited") || reason.includes("order quantity edited")) return "Order Edited";
    return null;
};
const movementBadgeTone = (row) => {
    const type = String(row.movement_type || "").toUpperCase();
    if (["MANUAL_ADJUSTMENT", "REPACK"].includes(type)) return "is-adjustment";
    if (type === "INVENTORY_OVERAGE") return "is-count-over";
    if (type === "INVENTORY_SHORTAGE") return "is-count-short";
    return Number(row.quantity_change_pc) < 0 ? "is-out" : "is-in";
};
const movementTypeOptionTone = (type) => {
    const code = String(type || "").toUpperCase();
    if (["SALE", "TRANSFER_OUT", "SPOILAGE", "INVENTORY_SHORTAGE", "RETURN_TO_SUPPLIER"].includes(code)) return "is-out";
    if (["MANUAL_ADJUSTMENT", "REPACK"].includes(code)) return "is-adjustment";
    if (code === "INVENTORY_OVERAGE") return "is-count-over";
    return code ? "is-in" : "is-all";
};
const movementSourceLink = (row) => {
    if (row.reference_type === "SHOP_ORDER" && row.source_shop_transaction_id) {
        return `/shopOrderTransaction/completedShopOrderTransaction/${row.source_shop_transaction_id}`;
    }
    if (row.reference_type === "ORDER_SUPPLIER" && row.source_supplier_transaction_id) {
        return `/ViewOrder/${row.source_supplier_transaction_id}`;
    }
    if (row.reference_type === "SPOILAGE") return "/spoilageList";
    if (row.reference_type === "RETURN_TO_SELLER") return "/rts/rTSList";
    if (row.reference_type === "STOCK_ORDER") return "/reports/reportModifiedStock";
    return null;
};

const InventoryOverview = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialProductId = Number(searchParams.get("product_id")) || null;
    const initialProductName = searchParams.get("product_name") || "";
    const [tab, setTab] = useState(1);
    const [selectedProductId, setSelectedProductId] = useState(initialProductId);
    const [selectedProductName, setSelectedProductName] = useState(initialProductName);
    const [summary, setSummary] = useState({});
    const [balances, setBalances] = useState([]);
    const [movements, setMovements] = useState([]);
    const [counts, setCounts] = useState([]);
    const [movementSearch, setMovementSearch] = useState("");
    const [movementType, setMovementType] = useState("");
    const [movementDates, setMovementDates] = useState(() => ({
        date_from: localDate(),
        date_to: localDate(),
    }));
    const [appliedMovementFilters, setAppliedMovementFilters] = useState(() => ({
        search: "",
        type: "",
        date_from: localDate(),
        date_to: localDate(),
    }));
    const [loading, setLoading] = useState(true);
    const [movementLoading, setMovementLoading] = useState(true);
    const [error, setError] = useState("");
    const [countDialog, setCountDialog] = useState(false);
    const [activeCount, setActiveCount] = useState(null);
    const [countValues, setCountValues] = useState({});
    const [savingCount, setSavingCount] = useState(false);

    const userId = Number(localStorage.getItem("auth_user_id")) || null;
    const warehouseParams = {};

    const loadOverview = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [summaryResponse, balanceResponse, countResponse] = await Promise.all([
                InventoryService.getSummary(warehouseParams),
                InventoryService.getBalances({ ...warehouseParams, per_page: 200 }),
                InventoryService.getCounts({ ...warehouseParams, per_page: 100 }),
            ]);
            setSummary(summaryResponse.data || {});
            setBalances(balanceResponse.data?.data || []);
            setCounts(countResponse.data?.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load inventory. Run the backend migrations and opening-balance backfill first.");
        } finally {
            setLoading(false);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const loadMovements = useCallback(async () => {
        setMovementLoading(true);
        setError("");
        try {
            const response = await InventoryService.getMovements({
                ...warehouseParams,
                product_id: selectedProductId || undefined,
                search: appliedMovementFilters.search || undefined,
                type: appliedMovementFilters.type || undefined,
                date_from: appliedMovementFilters.date_from,
                date_to: appliedMovementFilters.date_to,
                per_page: 200,
            });
            setMovements(response.data?.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to load inventory movements.");
        } finally {
            setMovementLoading(false);
        }
    }, [appliedMovementFilters, selectedProductId]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => { loadOverview(); }, [loadOverview]);
    useEffect(() => { loadMovements(); }, [loadMovements]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            const search = movementSearch.trim();

            if (search && selectedProductId) {
                setSelectedProductId(null);
                setSelectedProductName("");
                const nextParams = new URLSearchParams(searchParams);
                nextParams.delete("product_id");
                nextParams.delete("product_name");
                nextParams.set("tab", "movements");
                setSearchParams(nextParams);
            }

            setAppliedMovementFilters((current) => current.search === search
                ? current
                : { ...current, search });
        }, 400);

        return () => window.clearTimeout(timeoutId);
    }, [movementSearch]); // eslint-disable-line react-hooks/exhaustive-deps

    const movementTypes = useMemo(() => Array.from(new Set(movements.map((row) => row.movement_type))).sort(), [movements]);
    const selectedProductPeriod = useMemo(() => {
        if (!selectedProductId) return null;
        const latestMovement = movements.find((row) => Number(row.product_id) === Number(selectedProductId));
        const balance = balances.find((row) => Number(row.product_id) === Number(selectedProductId));
        const piecesPerPack = Number(latestMovement?.pieces_per_pack || balance?.pieces_per_pack || 1);
        const packaging = latestMovement?.packaging || balance?.packaging || "pack";
        const closingPieces = latestMovement ? Number(latestMovement.quantity_after_pc || 0) : null;

        return {
            name: selectedProductName || latestMovement?.product_name || balance?.product_name || `Product #${selectedProductId}`,
            piecesPerPack,
            packaging,
            closingPieces,
            closingPacks: closingPieces === null ? null : fullPackLabel(closingPieces, piecesPerPack, packaging),
        };
    }, [selectedProductId, selectedProductName, movements, balances]);

    const clearProductMovementFilter = () => {
        setSelectedProductId(null);
        setSelectedProductName("");
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("product_id");
        nextParams.delete("product_name");
        nextParams.set("tab", "movements");
        setSearchParams(nextParams);
    };

    const submitMovementFilters = (event) => {
        event.preventDefault();
        setAppliedMovementFilters((current) => ({
            ...current,
            type: movementType,
            date_from: movementDates.date_from,
            date_to: movementDates.date_to,
        }));
    };

    const openCount = async (id) => {
        setError("");
        try {
            const response = await InventoryService.getCount(id);
            const session = response.data;
            setActiveCount(session);
            setCountValues(Object.fromEntries((session.items || []).map((item) => [item.id, item.counted_quantity_pc ?? ""])));
            setCountDialog(true);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to open the inventory count.");
        }
    };

    const startCount = async () => {
        setSavingCount(true);
        setError("");
        try {
            const response = await InventoryService.createCount({
                user_id: userId,
                notes: "Physical inventory count",
            });
            const session = response.data;
            setActiveCount(session);
            setCountValues(Object.fromEntries((session.items || []).map((item) => [item.id, ""])));
            setCountDialog(true);
            await Promise.all([loadOverview(), loadMovements()]);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to start the inventory count.");
        } finally {
            setSavingCount(false);
        }
    };

    const saveCountItem = async (item) => {
        const value = countValues[item.id];
        if (value === "" || Number(value) < 0) return;
        const response = await InventoryService.updateCountItem(activeCount.id, item.id, {
            counted_quantity_pc: Number(value),
            user_id: userId,
        });
        setActiveCount((current) => ({
            ...current,
            items: current.items.map((row) => row.id === item.id ? { ...row, ...response.data } : row),
        }));
    };

    const completeCount = async () => {
        const missing = (activeCount.items || []).some((item) => countValues[item.id] === "");
        if (missing) {
            setError("Enter and save the actual quantity for every product before completing the count.");
            return;
        }
        setSavingCount(true);
        setError("");
        try {
            for (const item of activeCount.items || []) await saveCountItem(item);
            await InventoryService.completeCount(activeCount.id, { user_id: userId });
            setCountDialog(false);
            setActiveCount(null);
            await Promise.all([loadOverview(), loadMovements()]);
        } catch (requestError) {
            const errors = requestError.response?.data?.errors;
            setError(errors ? Object.values(errors).flat().join(" ") : requestError.response?.data?.message || "Unable to complete the inventory count.");
        } finally {
            setSavingCount(false);
        }
    };

    return (
        <main className="inventory-ledger-page">
            <section className="inventory-ledger-hero">
                <div className="inventory-ledger-hero__icon"><Inventory2OutlinedIcon /></div>
                <div>
                    <span>Piece-based inventory ledger</span>
                    <h1>Inventory Control Center</h1>
                    <p>Review immutable inventory movement history in one place.</p>
                </div>
                <div className="inventory-ledger-actions">
                    <Button variant="outlined" startIcon={<RefreshOutlinedIcon />} onClick={() => { loadOverview(); loadMovements(); }}>Refresh</Button>
                </div>
            </section>

            {error && <Alert severity="error" className="inventory-ledger-alert" onClose={() => setError("")}>{error}</Alert>}

            <section className="inventory-ledger-metrics">
                <article><small>Products tracked</small><strong>{number(summary.product_count)}</strong><span>balance records</span></article>
                <article><small>Physical pieces</small><strong>{number(summary.total_quantity_pc)}</strong><span>{number(summary.available_quantity_pc)} available</span></article>
                <article><small>Inventory value</small><strong>{money(summary.inventory_value)}</strong><span>at current product cost</span></article>
                <article className="inventory-ledger-metrics__shortage"><small>Month shortage</small><strong>{number(summary.month_count_shortage_percentage, 2)}%</strong><span>{number(summary.month_shortage_quantity_pc)} pieces · {money(summary.month_shortage_value)}</span></article>
            </section>

            <section className="inventory-ledger-panel">
                <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable">
                    <Tab value={0} disabled icon={<Inventory2OutlinedIcon />} iconPosition="start" label="Balances" />
                    <Tab value={1} icon={<HistoryOutlinedIcon />} iconPosition="start" label="Movement history" />
                    <Tab value={2} disabled icon={<FactCheckOutlinedIcon />} iconPosition="start" label="Physical counts" />
                </Tabs>

                {loading ? <div className="inventory-ledger-loading"><CircularProgress /><span>Loading inventory…</span></div> : null}

                {tab === 1 && <>
                    <div className="inventory-movement-filter-panel">
                        <div className="inventory-movement-filter-copy">
                            <strong>Filter movements</strong>
                            <span>Choose a movement type and date range to review its history.</span>
                        </div>
                        <form className="inventory-ledger-filter-form" onSubmit={submitMovementFilters}>
                            <FormControl size="small" className={`inventory-movement-type-filter ${movementTypeOptionTone(movementType)}`}>
                                <InputLabel>Movement type</InputLabel>
                                <Select
                                    value={movementType}
                                    label="Movement type"
                                    onChange={(event) => setMovementType(event.target.value)}
                                    MenuProps={{ classes: { paper: "inventory-movement-type-menu" } }}
                                >
                                    <MenuItem className="inventory-movement-type-option is-all" value="">All types</MenuItem>
                                    {movementTypes.map((type) => <MenuItem className={`inventory-movement-type-option ${movementTypeOptionTone(type)}`} value={type} key={type}>{type.replaceAll("_", " ")}</MenuItem>)}
                                </Select>
                            </FormControl>
                            <TextField size="small" type="date" label="From" value={movementDates.date_from} InputLabelProps={{ shrink: true }} onChange={(event) => setMovementDates((current) => ({ ...current, date_from: event.target.value }))} inputProps={{ max: movementDates.date_to || undefined }} />
                            <TextField size="small" type="date" label="To" value={movementDates.date_to} InputLabelProps={{ shrink: true }} onChange={(event) => setMovementDates((current) => ({ ...current, date_to: event.target.value }))} inputProps={{ min: movementDates.date_from || undefined }} />
                            <Button size="small" type="button" variant="outlined" onClick={() => setMovementDates({ date_from: localDate(), date_to: localDate() })}>Today</Button>
                            <Button type="submit" variant="contained" className="inventory-apply-filter" startIcon={<SearchOutlinedIcon />}>Apply filter</Button>
                        </form>
                    </div>
                    <div className="inventory-movement-search-row">
                        {!selectedProductId && <TextField size="small" placeholder="Search products..." value={movementSearch} onChange={(event) => setMovementSearch(event.target.value)} inputProps={{ maxLength: 100 }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlinedIcon /></InputAdornment> }} className="inventory-movement-search" />}
                        <span>{movementLoading ? <CircularProgress size={18} /> : `${movements.length} movements`}</span>
                    </div>
                    {selectedProductPeriod && <section className="movement-product-summary">
                        <div className="movement-product-summary__icon"><Inventory2OutlinedIcon /></div>
                        <div className="movement-product-summary__identity">
                            <span>Selected product</span>
                            <h3>{selectedProductPeriod.name}</h3>
                            <p>{selectedProductPeriod.piecesPerPack} pcs / {selectedProductPeriod.packaging} · {dateOnly(appliedMovementFilters.date_from)} to {dateOnly(appliedMovementFilters.date_to)}</p>
                        </div>
                        <div className="movement-product-summary__stock">
                            <span>Final stock</span>
                            <strong>{selectedProductPeriod.closingPieces === null ? "—" : (selectedProductPeriod.closingPacks || `${number(selectedProductPeriod.closingPieces)} pieces`)}</strong>
                            <small>{selectedProductPeriod.closingPieces === null ? "No movement in this period" : `${number(selectedProductPeriod.closingPieces)} closing pieces`}</small>
                        </div>
                        <Button size="small" color="inherit" onClick={clearProductMovementFilter}>Clear product</Button>
                    </section>}
                    <div className="inventory-ledger-table-wrap"><table className="inventory-ledger-table inventory-ledger-table--movements">
                        <thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Product</th><th>Change</th><th>Balance</th><th>Source</th></tr></thead>
                        <tbody>{movements.map((row) => <tr key={row.id}>
                            <td className="movement-date">{dateTime(row.occurred_at)}</td>
                            <td><span className={`inventory-movement-badge ${movementBadgeTone(row)}`} title={movementTypeLabel(row.movement_type)}>{movementTypeLabel(row.movement_type)}</span></td>
                            <td className="movement-details">{movementActionDetail(row) ? <span className={`movement-detail-badge ${movementActionDetail(row) === "Product Cancelled" ? "is-cancel" : "is-edit"}`}>{movementActionDetail(row)}</span> : <span className="movement-detail-empty">—</span>}</td>
                            <td className="movement-product"><strong>{row.product_name}</strong><small>{row.pieces_per_pack} pcs / {row.packaging || "pack"}</small></td>
                            <td className={`movement-change ${Number(row.quantity_change_pc) < 0 ? "inventory-qty-out" : "inventory-qty-in"}`}><b>{movementEquivalent(row)}</b><small>{Number(row.quantity_change_pc) > 0 ? "+" : ""}{number(row.quantity_change_pc)} pc</small></td>
                            <td className="movement-balance">
                                <strong>{movementBalanceLabel(row) || `${number(row.quantity_before_pc)} → ${number(row.quantity_after_pc)} pieces`}</strong>
                                {movementBalanceLabel(row) && <small>{number(row.quantity_before_pc)} → {number(row.quantity_after_pc)} pc</small>}
                            </td>
                            <td className="movement-source">{movementSourceLink(row) ? <Link to={movementSourceLink(row)} title="Open source transaction"><strong>{row.reference_type ? row.reference_type.replaceAll("_", " ") : "Manual"}</strong><span>#{row.source_shop_transaction_id || row.source_supplier_transaction_id || row.reference_id || "—"}</span></Link> : <><strong>{row.reference_type ? row.reference_type.replaceAll("_", " ") : "Manual"}</strong><span>#{row.reference_id || "—"}</span></>}<small>{row.user_name || "System"}</small></td>
                        </tr>)}</tbody>
                    </table>{!movements.length && <div className="inventory-ledger-empty">No movements found for this filter.</div>}</div>
                </>}

                {!loading && tab === 2 && <>
                    <div className="inventory-ledger-toolbar"><Button variant="contained" startIcon={<AddTaskOutlinedIcon />} onClick={startCount} disabled={savingCount}>Start physical count</Button><span>{counts.length} count sessions</span></div>
                    <div className="inventory-ledger-table-wrap"><table className="inventory-ledger-table">
                        <thead><tr><th>ID</th><th>Status</th><th>Products</th><th>Started</th><th>Completed</th><th></th></tr></thead>
                        <tbody>{counts.map((row) => <tr key={row.id}><td>#{row.id}</td><td><span className={`inventory-count-status is-${String(row.status).toLowerCase()}`}>{row.status}</span></td><td>{number(row.items_count)}</td><td>{dateTime(row.started_at)}</td><td>{dateTime(row.completed_at)}</td><td><Button size="small" onClick={() => openCount(row.id)}>View count</Button></td></tr>)}</tbody>
                    </table>{!counts.length && <div className="inventory-ledger-empty">No physical inventory sessions yet.</div>}</div>
                </>}
            </section>

            <Dialog open={countDialog} onClose={() => !savingCount && setCountDialog(false)} maxWidth="lg" fullWidth>
                <DialogTitle>Physical inventory #{activeCount?.id} · {activeCount?.status}</DialogTitle>
                <DialogContent dividers>
                    <Alert severity="info" sx={{ mb: 2 }}>Enter the actual total pieces. Boxes and individual pieces should be combined into one piece quantity.</Alert>
                    <div className="inventory-count-grid">{(activeCount?.items || []).map((item) => {
                        const counted = countValues[item.id];
                        const variance = counted === "" ? null : Number(counted) - Number(item.expected_quantity_pc);
                        return <Box className="inventory-count-row" key={item.id}>
                            <div><strong>{item.product?.product_name}</strong><span>Expected: {number(item.expected_quantity_pc)} pc</span></div>
                            <TextField size="small" type="number" label="Actual pieces" value={counted} disabled={activeCount.status !== "COUNTING"} inputProps={{ min: 0 }} onChange={(event) => setCountValues((current) => ({ ...current, [item.id]: event.target.value }))} onBlur={() => saveCountItem(item)} />
                            <div className={variance === null ? "" : variance < 0 ? "inventory-qty-out" : variance > 0 ? "inventory-qty-in" : ""}>{variance === null ? "Not counted" : `${variance > 0 ? "+" : ""}${number(variance)} variance`}</div>
                        </Box>;
                    })}</div>
                </DialogContent>
                <DialogActions><Button onClick={() => setCountDialog(false)}>Close</Button>{activeCount?.status === "COUNTING" && <Button variant="contained" onClick={completeCount} disabled={savingCount}>{savingCount ? "Completing…" : "Complete and post variance"}</Button>}</DialogActions>
            </Dialog>
        </main>
    );
};

export default InventoryOverview;
