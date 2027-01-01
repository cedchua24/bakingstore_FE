import React, { useEffect, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import LinearProgress from "@mui/material/LinearProgress";
import Pagination from "@mui/material/Pagination";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import accountingApi, { ensureAccountingSession } from "../Accounting/accountingApi";
import "../Catalog/Catalog.css";
import "./CustomerCreditList.css";

const money = (amount, currency) => new Intl.NumberFormat("en-PH", {
  style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 4,
}).format(Number(amount));

const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric" });
const creditActions = { added: "Credit added", applied: "Credit used", voided: "Receipt voided" };

function CreditOrderLink({ order }) {
  const orderId = /^(?:SO|CO)-([1-9]\d*)$/i.exec(order?.trim() ?? "")?.[1];

  if (!orderId) return order || "—";

  return (
    <Link className="customer-credit-order-link" to={`/shopOrderTransaction/completedShopOrderTransaction/${orderId}`}>
      SO-{orderId}
    </Link>
  );
}

function CustomerCreditHistory({ customer, onClose }) {
  const { customer_id: customerId, currency } = customer;
  const [history, setHistory] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const request = new AbortController();
    accountingApi.get("/integrations/customer-credits/history", {
      params: { customer_id: customerId, currency },
      signal: request.signal,
    }).then(({ data }) => {
      if (!request.signal.aborted) setHistory(data);
    }).catch((requestError) => {
      if (!request.signal.aborted) setError(requestError.response?.data?.message || requestError.message);
    });
    return () => request.abort();
  }, [customerId, currency]);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" classes={{ paper: "catalog-dialog customer-credit-dialog" }}
      aria-labelledby="customer-credit-history-title">
      <DialogTitle id="customer-credit-history-title">Credit history</DialogTitle>
      <DialogContent dividers>
        <div className="customer-credit-history-summary">
          <div className="customer-credit-history-customer">
            <strong>{customer.customer}</strong>
            <span>{customer.branch}</span>
          </div>
          {history && (
            <div className="customer-credit-total">
              <span>Remaining balance</span>
              <strong>{money(history.balance, currency)}</strong>
            </div>
          )}
        </div>
        {error ? <Alert severity="error">{error}</Alert>
          : !history ? <LinearProgress aria-label="Loading credit history" />
          : history.data.length === 0 ? <p className="mb-0">No credit activity at this branch.</p>
          : (
            <div className="customer-credit-history-table" role="region" aria-label="Credit activity" tabIndex={0}>
              <table className="catalog-table">
                <thead><tr>
                  <th>Date</th><th>Activity</th><th>Order</th><th>Payment method</th>
                  <th className="text-end">Credit change</th><th className="text-end">Balance after</th>
                </tr></thead>
                <tbody>{history.data.map(entry => (
                  <tr key={entry.id}>
                    <td className="text-nowrap">{entry.date ? dateFormat.format(new Date(`${entry.date}T00:00:00`)) : "—"}</td>
                    <td>{creditActions[entry.event]}</td>
                    <td><CreditOrderLink order={entry.order} /></td>
                    <td>{entry.event === "applied" ? "Customer Credit" : entry.payment_methods.join(", ") || "—"}</td>
                    <td className="text-end text-nowrap">{entry.event === "added" && "+"}{money(entry.amount, currency)}</td>
                    <td className="text-end text-nowrap fw-semibold">{money(entry.balance, currency)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
      </DialogContent>
      <DialogActions>
        <button type="button" className="catalog-button catalog-button-secondary" onClick={onClose}>Close</button>
      </DialogActions>
    </Dialog>
  );
}

export default function CustomerCreditList() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyCustomer, setHistoryCustomer] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    async function loadCredit() {
      try {
        const session = await ensureAccountingSession();
        if (!session) throw new Error("Connect to Central Accounting to see customer credit.");
        if (!active) return;
        const response = await accountingApi.get("/integrations/customer-credits", {
          params: { page, per_page: 50, search: search || undefined },
        });
        if (active) setResult(response.data);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCredit();
    return () => { active = false; };
  }, [page, search, refresh]);

  const submitSearch = (event) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <main className="catalog-page customer-credit-page">
      <header className="catalog-heading customer-credit-heading">
        <div className="customer-credit-heading-main">
          <span className="catalog-heading-icon"><AccountBalanceWalletOutlinedIcon aria-hidden="true" /></span>
          <div>
            <h1>Customer credit</h1>
            <p>{result?.branch_name || "Current branch"}</p>
          </div>
        </div>
        {!loading && !error && result?.totals.length > 0 && (
          <div className="customer-credit-total">
            <span>Total available credit</span>
            <div className="customer-credit-total-amounts">
              {result.totals.map(total => <strong key={total.currency}>{money(total.balance, total.currency)}</strong>)}
            </div>
          </div>
        )}
      </header>

      <section className="catalog-panel customer-credit-directory" aria-labelledby="customer-credit-balances-title">
        <div className="catalog-directory-toolbar">
          <h2 id="customer-credit-balances-title">Customer balances</h2>
          <Form className="customer-credit-toolbar" onSubmit={submitSearch}>
            <label className="catalog-search">
              <SearchRoundedIcon fontSize="small" aria-hidden="true" />
              <span className="visually-hidden">Customer name</span>
              <input type="search" value={searchInput} maxLength={120} placeholder="Search customer name"
                onChange={(event) => setSearchInput(event.target.value)} />
            </label>
            <button type="submit" className="catalog-button catalog-button-primary">Search</button>
            <button type="button" className="catalog-button catalog-button-secondary" onClick={() => setRefresh(value => value + 1)} disabled={loading}>
              <RefreshRoundedIcon fontSize="small" aria-hidden="true" />
              Refresh
            </button>
          </Form>
        </div>

        {loading && <p className="catalog-empty" role="status">Loading customer credit…</p>}
        {error && (
          <Alert className="catalog-list-alert" severity="error" action={<Button color="inherit" component={Link} to="/accounting">Connect</Button>}>
            {error}
          </Alert>
        )}
        {!loading && !error && result && (
          <>
            {result.data.length ? (
              <div className="catalog-table-scroll" role="region" aria-labelledby="customer-credit-balances-title" tabIndex={0}>
                <table className="catalog-table customer-credit-table" aria-labelledby="customer-credit-balances-title">
                  <thead>
                    <tr>
                      <th scope="col">Customer</th>
                      <th scope="col">Branch</th>
                      <th scope="col" className="text-end">Available credit</th>
                      <th scope="col" className="text-end">History</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.map(customer => (
                      <tr key={`${customer.customer_id}-${customer.currency}`}>
                        <th scope="row">{customer.customer}</th>
                        <td>{customer.branch}</td>
                        <td className="text-end customer-credit-amount">{money(customer.balance, customer.currency)}</td>
                        <td className="text-end">
                          <button type="button" className="catalog-button catalog-button-secondary customer-credit-history-button"
                            onClick={() => setHistoryCustomer(customer)} aria-label={`View credit history for ${customer.customer}`}>
                            <HistoryRoundedIcon fontSize="small" aria-hidden="true" />
                            <span>View history</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="catalog-empty">
                {search ? "No customers with credit history match this search." : "No customers with credit history at this branch."}
              </p>
            )}
            {result.last_page > 1 && (
              <div className="customer-credit-pagination">
                <Pagination count={result.last_page} page={page} onChange={(_, nextPage) => setPage(nextPage)} />
              </div>
            )}
          </>
        )}
      </section>
      {historyCustomer && <CustomerCreditHistory customer={historyCustomer} onClose={() => setHistoryCustomer(null)} />}
    </main>
  );
}
