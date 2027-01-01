import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Pagination from "@mui/material/Pagination";
import Chip from "@mui/material/Chip";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CustomerService from "./CustomerService";
import "./CustomerForm.css";

const initialFilters = {
  search: "",
  dateFrom: "",
  dateTo: "",
  customerStatus: "active",
  sortBy: "",
  sortDirection: "",
};

const sortOptions = [
  { value: "", label: "Default (first name A–Z)" },
  { value: "sales", label: "Lifetime sales" },
  { value: "created", label: "Created date" },
  { value: "last_order", label: "Last order date" },
];

const directionOptions = {
  sales: [
    { value: "highest", label: "Highest to lowest" },
    { value: "lowest", label: "Lowest to highest" },
  ],
  created: [
    { value: "highest", label: "Newest to oldest" },
    { value: "lowest", label: "Oldest to newest" },
  ],
  last_order: [
    { value: "highest", label: "Newest to oldest" },
    { value: "lowest", label: "Oldest to newest" },
  ],
};

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "2-digit",
});

const getRows = (response) => {
  const body = response?.data;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.customers)) return body.customers;
  if (Array.isArray(body?.data?.data)) return body.data.data;
  return [];
};

const getPagination = (response, rowCount) => {
  const pagination = response?.data?.pagination || {};
  const total = Number(pagination.total ?? rowCount);
  return {
    currentPage: Number(pagination.current_page ?? 1),
    perPage: Number(pagination.per_page ?? 100),
    total,
    lastPage: Number(pagination.last_page ?? Math.max(1, Math.ceil(total / 100))),
    from: Number(pagination.from ?? (rowCount ? 1 : 0)),
    to: Number(pagination.to ?? rowCount),
  };
};

const getSummary = (response, disabledResponse, pagination, rows, previousDisabledCount) => {
  const summary = response?.data?.summary || {};
  const disabledSummary = disabledResponse?.data?.summary || {};
  return {
    customersShown: Number(summary.customers_shown ?? pagination.total),
    withCompletedOrders: Number(
      summary.with_completed_orders
      ?? rows.filter((customer) => customer.last_order_date ?? customer.last_order_at ?? customer.date).length
    ),
    disabledCustomers: Number(summary.disabled_customers ?? disabledSummary.customers_shown ?? previousDisabledCount),
  };
};

const formatDate = (value) => {
  if (!value) return "No orders yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
};

const daysFromToday = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const orderUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((todayUtc - orderUtc) / 86400000);

  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days > 1) return `${days.toLocaleString()} days ago`;
  if (days === -1) return "In 1 day";
  return `In ${Math.abs(days).toLocaleString()} days`;
};

const customerName = (customer) =>
  [customer.first_name, customer.last_name].filter(Boolean).join(" ") || "Unnamed customer";

const CustomerValueReport = () => {
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [customers, setCustomers] = useState([]);
  const [showLifetimeSales, setShowLifetimeSales] = useState(false);
  const [pagination, setPagination] = useState({ currentPage: 1, perPage: 100, total: 0, lastPage: 1, from: 0, to: 0 });
  const [summary, setSummary] = useState({ customersShown: 0, withCompletedOrders: 0, disabledCustomers: 0 });
  const disabledCountRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [disablingId, setDisablingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCustomers = useCallback(async (activeFilters, page = 1, refreshDisabledCount = true) => {
    setLoading(true);
    setError("");

    const request = { page };
    if (activeFilters.search.trim()) request.search = activeFilters.search.trim();
    if (activeFilters.dateFrom) request.dateFrom = activeFilters.dateFrom;
    if (activeFilters.dateTo) request.dateTo = `${activeFilters.dateTo} 23:59:59`;
    if (activeFilters.customerStatus === "active") request.disabled = 0;
    if (activeFilters.customerStatus === "disabled") request.disabled = 1;
    if (activeFilters.sortBy) {
      request.sortBy = activeFilters.sortBy;
      request.sortDirection = activeFilters.sortDirection;
    }

    try {
      const primaryRequest = CustomerService.customerLastOrderListV2(request);
      const disabledRequest = !refreshDisabledCount
        ? Promise.resolve(null)
        : activeFilters.customerStatus === "disabled"
          ? primaryRequest
          : CustomerService.customerLastOrderListV2({ ...request, page: 1, disabled: 1 }).catch(() => null);
      const [response, disabledResponse] = await Promise.all([primaryRequest, disabledRequest]);
      const rows = getRows(response);
      const nextPagination = getPagination(response, rows.length);
      const nextSummary = getSummary(response, disabledResponse, nextPagination, rows, disabledCountRef.current);
      setCustomers(rows);
      setPagination(nextPagination);
      setSummary(nextSummary);
      disabledCountRef.current = nextSummary.disabledCustomers;
    } catch (requestError) {
      setCustomers([]);
      setPagination({ currentPage: 1, perPage: 100, total: 0, lastPage: 1, from: 0, to: 0 });
      setSummary({ customersShown: 0, withCompletedOrders: 0, disabledCustomers: 0 });
      setError(requestError?.response?.data?.message || "Unable to load the customer value report. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers(initialFilters);
  }, [loadCustomers]);

  const validationError = useMemo(() => {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
      return "Date from cannot be later than date to.";
    }
    return "";
  }, [filters.dateFrom, filters.dateTo]);

  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((current) => {
      if (name === "sortBy") {
        return { ...current, sortBy: value, sortDirection: value ? (current.sortDirection || "highest") : "" };
      }
      return { ...current, [name]: value };
    });
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    loadCustomers(initialFilters, 1);
  };

  const changePage = (_, page) => {
    loadCustomers(appliedFilters, page, false);
  };

  const disableCustomer = async (customer) => {
    const name = customerName(customer);
    if (!window.confirm(`Disable ${name}? They will no longer appear in the active customer list.`)) return;

    setDisablingId(customer.id);
    setError("");
    setNotice("");
    try {
      const response = await CustomerService.get(customer.id);
      await CustomerService.update(customer.id, { ...response.data, disabled: 1 });
      const nextPage = customers.length === 1 && pagination.currentPage > 1
        ? pagination.currentPage - 1
        : pagination.currentPage;
      await loadCustomers(appliedFilters, nextPage);
      setNotice(`${name} has been disabled.`);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || `Unable to disable ${name}. Please try again.`);
    } finally {
      setDisablingId(null);
    }
  };

  return (
    <div className="customer-page">
      <div className="customer-shell">
        <header className="customer-header">
          <div>
            <span className="customer-eyebrow">Customer management</span>
            <h1>Customer Overview</h1>
            <p>Review customer details, account status, lifetime sales, and recent order activity.</p>
          </div>
          <div className="customer-header__icon"><PeopleAltOutlinedIcon /></div>
        </header>

        {error && <Alert severity="error" className="customer-alert" onClose={() => setError("")}>{error}</Alert>}
        {notice && <Alert severity="success" className="customer-alert" onClose={() => setNotice("")}>{notice}</Alert>}

        <section className="customer-list-card">
          <div className="customer-list-header">
            <div>
              <h2>Customer directory</h2>
              <p>Search customer details or filter by account creation date.</p>
            </div>
            <div className="customer-count">
              <strong>{summary.customersShown.toLocaleString()}</strong>
              <span>Customers</span>
            </div>
          </div>

          <Form
            className="customer-filter"
            onSubmit={(event) => {
              event.preventDefault();
              if (!validationError) {
                setAppliedFilters(filters);
                loadCustomers(filters, 1);
              }
            }}
          >
            <Form.Group className="customer-field" style={{ flexBasis: "100%" }}>
              <Form.Label>Search customers</Form.Label>
              <Form.Control
                type="search"
                name="search"
                value={filters.search}
                onChange={updateFilter}
                placeholder="Search name, store, contact number, or email"
              />
            </Form.Group>
            <Form.Group className="customer-field">
              <Form.Label>Created from</Form.Label>
              <Form.Control type="date" name="dateFrom" value={filters.dateFrom} onChange={updateFilter} />
            </Form.Group>
            <Form.Group className="customer-field">
              <Form.Label>Created to</Form.Label>
              <Form.Control type="date" name="dateTo" value={filters.dateTo} onChange={updateFilter} />
            </Form.Group>
            <Form.Group className="customer-field">
              <Form.Label>Customer status</Form.Label>
              <Form.Select name="customerStatus" value={filters.customerStatus} onChange={updateFilter}>
                <option value="all">All customers</option>
                <option value="active">Active customers</option>
                <option value="disabled">Disabled customers</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="customer-field">
              <Form.Label>Sort by</Form.Label>
              <Form.Select name="sortBy" value={filters.sortBy} onChange={updateFilter}>
                {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="customer-field">
              <Form.Label>Order</Form.Label>
              <Form.Select name="sortDirection" value={filters.sortDirection} onChange={updateFilter} disabled={!filters.sortBy}>
                {!filters.sortBy && <option value="">Backend default</option>}
                {(directionOptions[filters.sortBy] || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Form.Select>
            </Form.Group>
            <Button type="submit" variant="contained" disabled={loading || Boolean(validationError)} className="customer-filter-button">
              Apply
            </Button>
            <Button type="button" variant="outlined" disabled={loading} onClick={clearFilters} className="customer-filter-button">
              Clear
            </Button>
          </Form>

          {validationError && <Alert severity="warning" style={{ marginBottom: 12 }}>{validationError}</Alert>}
          {loading && <LinearProgress color="warning" style={{ marginBottom: 12 }} />}

          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-4">
              <div className="border rounded p-3 h-100 bg-light">
                <small className="text-muted text-uppercase">Customers shown</small>
                <div className="fs-4 fw-bold">{summary.customersShown.toLocaleString()}</div>
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div className="border rounded p-3 h-100 bg-light">
                <small className="text-muted text-uppercase">With completed orders</small>
                <div className="fs-4 fw-bold">{summary.withCompletedOrders.toLocaleString()}</div>
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div className="border rounded p-3 h-100 bg-light">
                <small className="text-muted text-uppercase">Disabled customers</small>
                <div className="fs-4 fw-bold text-danger">{summary.disabledCustomers.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <Form.Check
            id="show-lifetime-sales"
            type="checkbox"
            label="Show lifetime sales"
            checked={showLifetimeSales}
            onChange={(event) => setShowLifetimeSales(event.target.checked)}
            className="mb-2"
          />
          <div className="table-responsive">
            <table className="table table-sm table-bordered table-hover align-middle">
              <thead>
                <tr className="table-secondary">
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Address</th>
                  <th>Created</th>
                  <th>Last order</th>
                  <th className="text-end">Lifetime sales</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {!loading && customers.length === 0 && (
                  <tr><td colSpan="8" className="text-center text-muted py-4">No customers match this registration range.</td></tr>
                )}
                {customers.map((customer) => {
                  const lastOrder = customer.last_order_date ?? customer.last_order_at ?? customer.date;
                  const isDisabled = Number(customer.disabled) !== 0 || appliedFilters.customerStatus === "disabled";
                  return (
                    <tr key={customer.id} className={isDisabled ? "customer-value-row--disabled" : ""}>
                      <td>{customer.id}</td>
                      <td className="customer-name-cell">
                        <strong>{customerName(customer)}</strong>
                        {customer.store_name && <span>{customer.store_name}</span>}
                        {isDisabled && <span className="customer-disabled-label">Disabled account</span>}
                      </td>
                      <td><div>{customer.contact_number || "—"}</div><small className="text-muted">{customer.email || "No email"}</small></td>
                      <td>{customer.address || <span className="text-muted">No address</span>}</td>
                      <td>{formatDate(customer.created_at)}</td>
                      <td>
                        <div>{formatDate(lastOrder)}</div>
                        {lastOrder && <small className="text-muted">{daysFromToday(lastOrder)}</small>}
                      </td>
                      <td className="text-end fw-semibold">
                        {showLifetimeSales
                          ? currency.format(Number(customer.lifetime_sales ?? customer.total_sales ?? 0))
                          : "****"}
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Link to={`/customers/${customer.id}`}>Profile</Link>
                          <Link to={`/customers/customerTransactionList/${customer.id}`}>Transactions</Link>
                          {isDisabled ? (
                            <Chip
                              icon={<BlockOutlinedIcon />}
                              label="Disabled"
                              color="error"
                              size="small"
                              variant="outlined"
                              sx={{ bgcolor: "#fff5f4", fontWeight: 700 }}
                            />
                          ) : (
                            <Button
                              size="small"
                              color="error"
                              variant="outlined"
                              startIcon={<BlockOutlinedIcon />}
                              onClick={() => disableCustomer(customer)}
                              disabled={disablingId !== null}
                              sx={{
                                minWidth: 0,
                                py: 0.35,
                                px: 1.1,
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                textTransform: "none",
                                borderColor: "#efaaa4",
                                bgcolor: "#fff7f6",
                                "&:hover": { borderColor: "#d92d20", bgcolor: "#ffebe9" },
                              }}
                            >
                              {disablingId === customer.id ? "Disabling..." : "Disable"}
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
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mt-3">
            <small className="text-muted">
              Showing {pagination.from.toLocaleString()}–{pagination.to.toLocaleString()} of {pagination.total.toLocaleString()} customers · {pagination.perPage} per page
            </small>
            {pagination.lastPage > 1 && (
              <Pagination
                count={pagination.lastPage}
                page={pagination.currentPage}
                onChange={changePage}
                disabled={loading}
                color="primary"
                showFirstButton
                showLastButton
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default CustomerValueReport;
