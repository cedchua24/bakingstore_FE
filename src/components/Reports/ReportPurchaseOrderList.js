import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditCalendarRoundedIcon from '@mui/icons-material/EditCalendarRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import HighlightOffRoundedIcon from '@mui/icons-material/HighlightOffRounded';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import CentralPurchaseOrderPaymentService from '../Accounting/CentralPurchaseOrderPaymentService';
import { ensureAccountingSession } from '../Accounting/accountingApi';
import { centralCustomerPaymentLabel } from '../Accounting/useCentralCustomerPaymentSummaries';
import OrderSupplierTransactionService from '../OrderSupplierTransaction/OrderSupplierTransactionService';
import SupplierService from '../Supplier/SupplierService.service';
import './ReportPurchaseOrderList.css';

const emptyReport = {
    data: [],
    payment: [],
    total_balance: {},
    total_paid: {},
    code: '',
    message: '',
    total_sales: 0,
};

const formatDateInput = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getDaysAgoLabel = (value) => {
    if (!value) return '';

    const sentDate = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(sentDate.getTime())) return '';

    const today = new Date();
    const sentDay = new Date(sentDate.getFullYear(), sentDate.getMonth(), sentDate.getDate());
    const currentDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const daysAgo = Math.max(0, Math.floor((currentDay - sentDay) / 86400000));

    if (daysAgo === 0) return 'Sent today';
    return `${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`;
};

const formatStatusLabel = (value, fallback = 'Pending') =>
    String(value || fallback)
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getCurrentMonthFilters = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    return {
        dateFrom: formatDateInput(new Date(year, month, 1)),
        dateTo: formatDateInput(new Date(year, month + 1, 0)),
        dateField: 'order_date',
        supplier_id: '',
        status: '',
        payment_status: '',
        approval_status: '',
    };
};

const getRequestFilters = (filters) => {
    const requestFilters = {};

    if (filters?.dateFrom) requestFilters.dateFrom = filters.dateFrom;
    if (filters?.dateTo) requestFilters.dateTo = filters.dateTo;
    if (filters?.dateField === 'order_date' || filters?.dateField === 'updated_at') {
        requestFilters.dateField = filters.dateField;
    }
    if (filters?.supplier_id) requestFilters.supplier_id = filters.supplier_id;
    if (filters?.status) requestFilters.status = filters.status;
    if (filters?.approval_status) requestFilters.approval_status = filters.approval_status;
    if (filters?.payment_status !== '' && filters?.payment_status !== undefined) {
        requestFilters.payment_status = filters.payment_status;
    }

    return Object.keys(requestFilters).length ? requestFilters : undefined;
};

const fetchAllPurchaseOrders = (filters) =>
    OrderSupplierTransactionService.fetchAllOrderSupplier(filters);

const deletePurchaseOrder = (id) =>
    OrderSupplierTransactionService.delete(id);

const canDeleteEmptyOrder = (order) =>
    Number(order.total_transaction_price) === 0
    && Number(order.payment_status) !== 1
    && order.status === 'PENDING';

const getPaymentStatus = (order, summary, accountingError) => {
    if (summary?.settlement_status) return summary.settlement_status.toUpperCase();
    if (summary?.purchase_order?.status === 'partially_paid') return 'PARTIALLY_PAID';
    if (summary?.purchase_order?.status === 'paid' || accountingError) return 'SETTLEMENT_UNVERIFIED';
    if (summary) return 'PENDING';
    return Number(order.payment_status) === 1 ? 'COMPLETED' : 'PENDING';
};

const ReportPurchaseOrderList = ({
    fetchReport = fetchAllPurchaseOrders,
    title = 'Purchase order report',
    description = 'Review supplier orders, payment progress, and delivery activity in one place.',
    emptyMessage = 'No purchase orders found',
    allowDateEdit = true,
    allowDelete = true,
    showFilters = true,
    deleteOrderRequest = deletePurchaseOrder,
    canDeleteOrder = canDeleteEmptyOrder,
    deleteActionLabel = 'Delete',
    deleteDialogTitle = 'Delete purchase order?',
    deleteDialogText = 'This purchase order will be removed. This action cannot be undone.',
    fixedPaymentStatus,
}) => {
    const isAdmin = Number(localStorage.getItem('role_as')) === 2;
    const [report, setReport] = useState(emptyReport);
    const [filters, setFilters] = useState(() => ({
        ...getCurrentMonthFilters(),
        ...(fixedPaymentStatus !== undefined ? { payment_status: fixedPaymentStatus } : {}),
    }));
    const [suppliers, setSuppliers] = useState([]);
    const [suppliersLoading, setSuppliersLoading] = useState(true);
    const [filterErrors, setFilterErrors] = useState({});
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [dateDialog, setDateDialog] = useState({ open: false, id: 0, created_at: '' });
    const [updatingDate, setUpdatingDate] = useState(false);
    const [error, setError] = useState('');
    const [accountingSummaries, setAccountingSummaries] = useState({});
    const [accountingError, setAccountingError] = useState('');
    const [appliedPaymentStatus, setAppliedPaymentStatus] = useState('');

    const loadAccountingSummaries = useCallback(async (orders = []) => {
        const orderIds = orders
            .map((order) => Number(order.id))
            .filter((orderId) => Number.isInteger(orderId) && orderId > 0);

        setAccountingError('');
        if (orderIds.length === 0) {
            setAccountingSummaries({});
            return;
        }

        try {
            const token = await ensureAccountingSession();
            if (!token) throw new Error('Sign in to load Central Accounting payments.');
            setAccountingSummaries(
                await CentralPurchaseOrderPaymentService.summaries(orderIds)
            );
        } catch (accountingError) {
            setAccountingSummaries({});
            setAccountingError(accountingError.response?.data?.message || accountingError.message || 'Unable to verify PO settlement with Central Accounting.');
        }
    }, []);

    const loadReport = useCallback((dateFilters) => {
        setLoading(true);
        setError('');
        const requestFilters = { ...dateFilters };
        const paymentStatus = requestFilters.payment_status;
        const isSettlementFilter = ['PENDING', 'PARTIALLY_PAID', 'PAYMENT_RECORDED', 'COMPLETED'].includes(paymentStatus);
        if (isSettlementFilter) delete requestFilters.payment_status;
        setAppliedPaymentStatus(isSettlementFilter ? paymentStatus : '');
        return fetchReport(Object.keys(requestFilters).length ? requestFilters : undefined)
            .then(async (response) => {
                const nextReport = response.data || emptyReport;
                setReport(nextReport);
                await loadAccountingSummaries(Array.isArray(nextReport.data) ? nextReport.data : []);
            })
            .catch(() => {
                setError('The purchase order report could not be loaded. Please try again.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [fetchReport, loadAccountingSummaries]);

    useEffect(() => {
        loadReport(getRequestFilters({
            ...getCurrentMonthFilters(),
            ...(fixedPaymentStatus !== undefined ? { payment_status: fixedPaymentStatus } : {}),
        }));
    }, [fixedPaymentStatus, loadReport]);

    useEffect(() => {
        SupplierService.getAll()
            .then((response) => {
                setSuppliers(Array.isArray(response.data) ? response.data : []);
            })
            .catch(() => {
                setError('The supplier list could not be loaded.');
            })
            .finally(() => {
                setSuppliersLoading(false);
            });
    }, []);

    const currency = (value) =>
        new Intl.NumberFormat('en-PH', {
            style: 'currency',
            currency: 'PHP',
        }).format(Number(value || 0));

    const formatDate = (value) => {
        if (!value) return '—';
        const normalized = String(value).replace(' ', 'T');
        const date = new Date(normalized);
        if (Number.isNaN(date.getTime())) return value;
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
        }).format(date);
    };

    const rows = useMemo(() => (Array.isArray(report.data) ? report.data : [])
        .filter(order => !appliedPaymentStatus ||
            getPaymentStatus(order, accountingSummaries[String(order.id)], accountingError) === appliedPaymentStatus),
    [report.data, appliedPaymentStatus, accountingSummaries, accountingError]);
    const visibleRows = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return rows;
        return rows.filter((row) =>
            [
                row.id,
                row.invoice_number,
                row.supplier_name,
                row.requestor,
                row.approval,
                row.approval_status,
                row.status,
            ].some((value) => String(value || '').toLowerCase().includes(term))
        );
    }, [rows, search]);

    const totalOrders = rows.length;
    const reportTotal = rows.reduce((sum, row) => sum + Number(row.total_transaction_price || 0), 0);
    const totalRecorded = rows.reduce((sum, order) => {
        const summary = accountingSummaries[String(order.id)];
        if (summary) return sum + Number(summary.total_payment || 0);
        if (Number(order.payment_status) === 1) return sum + Number(order.total_transaction_price || 0);
        const legacyPayments = Array.isArray(order.mode_of_payment) ? order.mode_of_payment : [];
        return sum + legacyPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0);
    }, 0);
    const totalBalance = Math.max(0, reportTotal - totalRecorded);
    const selectedDateLabel = filters.dateField === 'updated_at' ? 'Received date' : 'Order date';

    const applyFilters = () => {
        const errors = {};
        if (!filters.dateFrom) errors.dateFrom = 'Start date is required.';
        if (!filters.dateTo) errors.dateTo = 'End date is required.';
        if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
            errors.dateTo = 'End date must be after the start date.';
        }
        setFilterErrors(errors);
        if (Object.keys(errors).length === 0) {
            loadReport(getRequestFilters(filters));
        }
    };

    const showAllOrders = () => {
        const allFilters = { ...filters, dateFrom: '', dateTo: '' };
        setFilters(allFilters);
        setFilterErrors({});
        loadReport(getRequestFilters(allFilters));
    };

    const openDateEditor = (id) => {
        setUpdatingDate(true);
        OrderSupplierTransactionService.get(id)
            .then((response) => {
                const value = response.data?.created_at
                    ? String(response.data.created_at).split(' ')[0]
                    : '';
                setDateDialog({ open: true, id, created_at: value });
            })
            .catch(() => {
                setError('The draft date could not be loaded.');
            })
            .finally(() => {
                setUpdatingDate(false);
            });
    };

    const updateDate = () => {
        setUpdatingDate(true);
        OrderSupplierTransactionService.updateDateOrderSupplier({
            id: dateDialog.id,
            created_at: dateDialog.created_at,
        })
            .then(() => {
                setDateDialog({ open: false, id: 0, created_at: '' });
                loadReport(getRequestFilters(filters));
            })
            .catch(() => {
                setError('The draft date could not be updated.');
            })
            .finally(() => {
                setUpdatingDate(false);
            });
    };

    const deleteOrder = () => {
        setDeleting(true);
        deleteOrderRequest(deleteId)
            .then(() => {
                setDeleteId(null);
                loadReport(getRequestFilters(filters));
            })
            .catch(() => {
                setError('The purchase order could not be deleted.');
            })
            .finally(() => {
                setDeleting(false);
            });
    };

    const statusClass = (value) => {
        const normalized = String(value || 'pending').toLowerCase().replaceAll('_', '-');
        return `po-report-status po-report-status-${normalized}`;
    };

    return (
        <main className="po-report-page">
            <div className="po-report-shell">
                <header className="po-report-header">
                    <div className="po-report-header-icon">
                        <ReceiptLongRoundedIcon />
                    </div>
                    <div>
                        <span>Reports</span>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                </header>

                {error && <Alert className="po-report-alert" severity="error">{error}</Alert>}

                {showFilters && <section className="po-report-filters">
                    <div className="po-report-filter-heading">
                        <div>
                            <span>Report range</span>
                            <h2>Filter purchase orders</h2>
                        </div>
                        <CalendarMonthRoundedIcon />
                    </div>
                    <div className="po-report-filter-grid">
                        <TextField
                            select
                            label="Date type"
                            value={filters.dateField}
                            onChange={(event) => setFilters({ ...filters, dateField: event.target.value })}
                            helperText="Choose which date to filter"
                            fullWidth
                        >
                            <MenuItem value="order_date">Order date</MenuItem>
                            <MenuItem value="updated_at">Received date</MenuItem>
                        </TextField>
                        <TextField
                            label={`${selectedDateLabel} from`}
                            type="date"
                            value={filters.dateFrom}
                            onChange={(event) => setFilters({ ...filters, dateFrom: event.target.value })}
                            error={Boolean(filterErrors.dateFrom)}
                            helperText={filterErrors.dateFrom || ' '}
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label={`${selectedDateLabel} to`}
                            type="date"
                            value={filters.dateTo}
                            onChange={(event) => setFilters({ ...filters, dateTo: event.target.value })}
                            error={Boolean(filterErrors.dateTo)}
                            helperText={filterErrors.dateTo || ' '}
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <Autocomplete
                            options={suppliers}
                            value={suppliers.find((supplier) =>
                                String(supplier.id) === String(filters.supplier_id)
                            ) || null}
                            onChange={(_, supplier) => setFilters({
                                ...filters,
                                supplier_id: supplier?.id || '',
                            })}
                            getOptionLabel={(supplier) => supplier.supplier_name || ''}
                            isOptionEqualToValue={(option, value) =>
                                String(option.id) === String(value.id)
                            }
                            loading={suppliersLoading}
                            disabled={suppliersLoading}
                            noOptionsText="No suppliers found"
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Supplier"
                                    helperText="Optional — type to search"
                                    fullWidth
                                />
                            )}
                        />
                        <TextField
                            select
                            label="Delivery status"
                            className={`po-report-status-filter delivery ${filters.status
                                ? String(filters.status).toLowerCase().replaceAll('_', '-')
                                : 'all'}`}
                            value={filters.status}
                            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
                            helperText="Optional"
                            fullWidth
                        >
                            <MenuItem className="po-report-filter-option all" value="">
                                <FilterAltOutlinedIcon /> All delivery statuses
                            </MenuItem>
                            <MenuItem className="po-report-filter-option pending" value="PENDING">
                                <PendingActionsRoundedIcon /> Pending
                            </MenuItem>
                            <MenuItem className="po-report-filter-option send-to-supplier" value="SEND_TO_SUPPLIER">
                                <LocalShippingOutlinedIcon /> Sent to supplier
                            </MenuItem>
                            <MenuItem className="po-report-filter-option completed" value="COMPLETED">
                                <CheckCircleOutlineRoundedIcon /> Completed
                            </MenuItem>
                        </TextField>
                        <TextField
                            select
                            label="Payment status"
                            className={`po-report-status-filter payment ${filters.payment_status === ''
                                ? 'all'
                                : filters.payment_status === 'PAYMENT_RECORDED' ? 'payment-recorded'
                                    : filters.payment_status === 'COMPLETED' ? 'completed' : 'pending'}`}
                            value={filters.payment_status}
                            onChange={(event) => setFilters({ ...filters, payment_status: event.target.value })}
                            helperText={fixedPaymentStatus !== undefined ? 'Fixed for this report' : 'Optional'}
                            disabled={fixedPaymentStatus !== undefined}
                            fullWidth
                        >
                            <MenuItem className="po-report-filter-option all" value="">
                                <FilterAltOutlinedIcon /> All payment statuses
                            </MenuItem>
                            <MenuItem className="po-report-filter-option pending" value={fixedPaymentStatus === 0 ? 0 : 'PENDING'}>
                                <PendingActionsRoundedIcon /> Pending
                            </MenuItem>
                            <MenuItem className="po-report-filter-option pending" value="PARTIALLY_PAID">Partially paid</MenuItem>
                            <MenuItem className="po-report-filter-option payment-recorded" value="PAYMENT_RECORDED">Payment recorded</MenuItem>
                            <MenuItem className="po-report-filter-option completed" value="COMPLETED">
                                <CheckCircleOutlineRoundedIcon /> Completed
                            </MenuItem>
                        </TextField>
                        <TextField
                            select
                            label="Approval status"
                            className={`po-report-status-filter approval ${filters.approval_status
                                ? String(filters.approval_status).toLowerCase()
                                : 'all'}`}
                            value={filters.approval_status}
                            onChange={(event) => setFilters({ ...filters, approval_status: event.target.value })}
                            helperText="Optional"
                            fullWidth
                        >
                            <MenuItem className="po-report-filter-option all" value="">
                                <FilterAltOutlinedIcon /> All approval statuses
                            </MenuItem>
                            <MenuItem className="po-report-filter-option pending" value="PENDING">
                                <PendingActionsRoundedIcon /> Pending
                            </MenuItem>
                            <MenuItem className="po-report-filter-option completed" value="APPROVED">
                                <CheckCircleOutlineRoundedIcon /> Approved
                            </MenuItem>
                            <MenuItem className="po-report-filter-option rejected" value="REJECTED">
                                <HighlightOffRoundedIcon /> Rejected
                            </MenuItem>
                        </TextField>
                        <div className="po-report-filter-actions">
                            <Button variant="contained" onClick={applyFilters} disabled={loading}>
                                Generate report
                            </Button>
                            <Button variant="outlined" onClick={showAllOrders} disabled={loading}>
                                All
                            </Button>
                        </div>
                    </div>
                    {loading && <LinearProgress className="po-report-progress" />}
                </section>}

                <section className="po-report-metrics">
                    <article>
                        <span className="po-report-metric-icon"><ReceiptLongRoundedIcon /></span>
                        <div><small>Orders</small><strong>{totalOrders}</strong></div>
                    </article>
                    <article>
                        <span className="po-report-metric-icon"><Inventory2OutlinedIcon /></span>
                        <div><small>Order value</small><strong>{currency(reportTotal)}</strong></div>
                    </article>
                    <article>
                        <span className="po-report-metric-icon paid"><PaymentsOutlinedIcon /></span>
                        <div><small>Total recorded</small><strong>{currency(totalRecorded)}</strong></div>
                    </article>
                    <article>
                        <span className="po-report-metric-icon balance"><AccountBalanceWalletOutlinedIcon /></span>
                        <div><small>Balance</small><strong>{currency(totalBalance)}</strong></div>
                    </article>
                </section>

                <section className="po-report-table-card">
                    <div className="po-report-table-toolbar">
                        <div>
                            <span>Purchase orders</span>
                            <h2>Report details</h2>
                        </div>
                        <TextField
                            className="po-report-search"
                            size="small"
                            placeholder="Search order, supplier, or person"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            InputProps={{ startAdornment: <SearchRoundedIcon /> }}
                        />
                    </div>

                    <div className="po-report-table-scroll">
                        <table className="po-report-table">
                            <thead>
                                <tr>
                                    <th>Order / Supplier</th>
                                    <th>Financials</th>
                                    <th>People</th>
                                    <th>Status</th>
                                    <th>Timeline</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!loading && visibleRows.length === 0 && (
                                    <tr>
                                        <td colSpan="6">
                                            <div className="po-report-empty">
                                                <ReceiptLongRoundedIcon />
                                                <strong>{emptyMessage}</strong>
                                                <span>Try another date range or search term.</span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                                {visibleRows.map((order) => {
                                    const legacyPaymentRows = Array.isArray(order.mode_of_payment)
                                        ? order.mode_of_payment
                                        : [];
                                    const centralSummary = accountingSummaries[String(order.id)];
                                    const centralPaymentRows = Array.isArray(centralSummary?.data)
                                        ? centralSummary.data
                                            .filter((payment) => payment.status === 'posted')
                                            .flatMap((payment) => (payment.lines || []).map((line) => ({
                                                id: `central-${payment.id}-${line.id}`,
                                                bank_name: centralCustomerPaymentLabel(line) || 'Central Accounting',
                                                amount: line.amount,
                                                account_description: '',
                                                account_number: '',
                                            })))
                                        : [];
                                    const paymentRows = centralSummary ? centralPaymentRows : legacyPaymentRows;
                                    const paymentStatus = getPaymentStatus(order, centralSummary, accountingError);
                                    const canDelete = canDeleteOrder(order);
                                    const deliveryCompleted = String(order.status).toUpperCase() === 'COMPLETED';
                                    const supplierProcessingAge =
                                        String(order.status).toUpperCase() === 'SEND_TO_SUPPLIER'
                                            ? getDaysAgoLabel(order.send_date)
                                            : '';

                                    return (
                                        <tr key={order.id}>
                                            <td>
                                                <strong className="po-report-order-id">PO-{order.id}</strong>
                                                <span className="po-report-muted">
                                                    {order.invoice_number || 'No invoice'}
                                                </span>
                                                <strong className="po-report-supplier-name">
                                                    {order.supplier_name || '—'}
                                                </strong>
                                            </td>
                                            <td>
                                                <div className="po-report-financials">
                                                    <span>
                                                        <small>Order total</small>
                                                        <strong>{currency(order.total_transaction_price)}</strong>
                                                    </span>
                                                    {paymentRows.length === 0 ? (
                                                        <span>
                                                            <small>Payments</small>
                                                            <em>No payment</em>
                                                        </span>
                                                    ) : paymentRows.map((payment) => (
                                                        <span key={payment.id || `${payment.amount}-${payment.account_number}`}>
                                                            <small>{payment.bank_name || 'Payment'}</small>
                                                            <strong>{currency(payment.amount)}</strong>
                                                            <em>
                                                                {[payment.account_description, payment.account_number]
                                                                    .filter(Boolean).join(' · ')}
                                                            </em>
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="po-report-pair">
                                                    <span>
                                                        <small>Requestor</small>
                                                        <strong>{order.requestor || '—'}</strong>
                                                    </span>
                                                    <span>
                                                        <small>Approver</small>
                                                        <strong>{order.approval || '—'}</strong>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="po-report-status-list">
                                                    <span>
                                                        <small>Approval</small>
                                                        <b className={statusClass(order.approval_status)}>
                                                            {formatStatusLabel(order.approval_status)}
                                                        </b>
                                                    </span>
                                                    <span>
                                                        <small>Delivery</small>
                                                        <b className={statusClass(order.status)}>
                                                            {formatStatusLabel(order.status)}
                                                        </b>
                                                    </span>
                                                    <span>
                                                        <small>Payment</small>
                                                        <b className={statusClass(paymentStatus)}>
                                                            {formatStatusLabel(paymentStatus)}
                                                        </b>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="po-report-timeline">
                                                    <span>
                                                        <small>Draft</small>
                                                        {formatDate(order.created_at)}
                                                        {allowDateEdit && order.status === 'PENDING' && (
                                                            <Tooltip title="Update draft date">
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => openDateEditor(order.id)}
                                                                    disabled={updatingDate}
                                                                >
                                                                    <EditCalendarRoundedIcon />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
                                                    </span>
                                                    <span>
                                                        <small>Sent</small>
                                                        <span className="po-report-sent-date">
                                                            {formatDate(order.send_date)}
                                                            {supplierProcessingAge && (
                                                                <em>
                                                                    <ScheduleRoundedIcon />
                                                                    {supplierProcessingAge}
                                                                </em>
                                                            )}
                                                        </span>
                                                    </span>
                                                    {deliveryCompleted && (
                                                        <span className="received">
                                                            <small>Received</small>
                                                            {formatDate(order.updated_at)}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="po-report-actions">
                                                    <Button
                                                        component={Link}
                                                        to={`/viewOrder/${order.id}`}
                                                        startIcon={<VisibilityOutlinedIcon />}
                                                        className="view"
                                                    >
                                                        View
                                                    </Button>
                                                    <Button
                                                        component={Link}
                                                        to={`/editSupplierTransaction/${order.id}`}
                                                        startIcon={<EditNoteRoundedIcon />}
                                                        className="invoice"
                                                    >
                                                        Invoice
                                                    </Button>
                                                    <Button
                                                        component={Link}
                                                        to={`/paymentOrder/${order.id}`}
                                                        startIcon={<PaymentsOutlinedIcon />}
                                                        className="payment"
                                                    >
                                                        Payment
                                                    </Button>
                                                    <Button
                                                        component={Link}
                                                        to={`/orderSupplierApproval/${order.id}`}
                                                        className="review"
                                                    >
                                                        Review
                                                    </Button>
                                                    {(isAdmin || order.status !== 'COMPLETED') && (
                                                        <Button
                                                            component={Link}
                                                            to={`/addProductOrderSupplierTransaction/${order.id}`}
                                                            className="products"
                                                        >
                                                            Products
                                                        </Button>
                                                    )}
                                                    <Button
                                                        component={Link}
                                                        to={`/printOrderSupplier/${order.id}`}
                                                        startIcon={<PictureAsPdfOutlinedIcon />}
                                                        className="print"
                                                    >
                                                        Print
                                                    </Button>
                                                    {allowDelete && canDelete && (
                                                        <Button
                                                            onClick={() => setDeleteId(order.id)}
                                                            startIcon={<DeleteOutlineRoundedIcon />}
                                                            className="delete"
                                                        >
                                                            {deleteActionLabel}
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <Dialog open={deleteId !== null} onClose={() => !deleting && setDeleteId(null)}>
                <DialogTitle>{deleteDialogTitle}</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {deleteDialogText} PO-{deleteId}.
                    </DialogContentText>
                </DialogContent>
                {deleting && <div className="po-report-dialog-loading"><CircularProgress size={25} /></div>}
                <DialogActions>
                    <Button onClick={() => setDeleteId(null)} disabled={deleting}>Keep order</Button>
                    <Button color="error" variant="contained" onClick={deleteOrder} disabled={deleting}>
                        {deleteActionLabel}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={dateDialog.open}
                onClose={() => !updatingDate && setDateDialog({ open: false, id: 0, created_at: '' })}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>Update draft date</DialogTitle>
                <DialogContent>
                    <DialogContentText className="po-report-date-help">
                        Change the recorded draft date for PO-{dateDialog.id}.
                    </DialogContentText>
                    <TextField
                        type="date"
                        label="Draft date"
                        value={dateDialog.created_at}
                        onChange={(event) => setDateDialog({ ...dateDialog, created_at: event.target.value })}
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                    />
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setDateDialog({ open: false, id: 0, created_at: '' })}
                        disabled={updatingDate}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={updateDate}
                        disabled={updatingDate || !dateDialog.created_at}
                    >
                        Save date
                    </Button>
                </DialogActions>
            </Dialog>
        </main>
    );
};

export default ReportPurchaseOrderList;
