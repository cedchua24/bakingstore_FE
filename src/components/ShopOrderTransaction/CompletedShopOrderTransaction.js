import React, { useState, useEffect } from "react";
import { useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import ShopOrderTransactionService from "./ShopOrderTransactionService";
import ShopOrderService from "../OtherService/ShopOrderService";
import InventoryService from "../Inventory/InventoryService";
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import Stepper from '@mui/material/Stepper';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import ModeOfPaymentService from "../OtherService/ModeOfPaymentService";
import StorefrontIcon from '@mui/icons-material/Storefront';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PaymentIcon from '@mui/icons-material/Payment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { formatPaymentLabel } from "./shopOrderPaymentHelpers";
import CentralCustomerPaymentService from "../Accounting/CentralCustomerPaymentService";
import { centralCustomerPaymentLabel } from "../Accounting/useCentralCustomerPaymentSummaries";

const quantityFormat = (value) => Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const movementDetail = (movement) => {
    const reason = String(movement.reason || '').toLowerCase();
    if (reason.includes('cancel') || reason.includes('removed from order')) return 'Product cancelled';
    if (reason.includes('order line edited') || reason.includes('order quantity edited')) return 'Order edited';
    return movement.reason || 'Original sale';
};
const movementChange = (movement) => {
    const change = Number(movement.quantity_change_pc || 0);
    const absolutePieces = Math.abs(change);
    const sign = change < 0 ? '−' : change > 0 ? '+' : '';
    const perPack = Math.max(Number(movement.pieces_per_pack || 1), 1);
    if (perPack > 1 && absolutePieces % perPack === 0) {
        const packs = absolutePieces / perPack;
        const unit = movement.packaging || 'Box';
        const unitLabel = packs === 1 ? unit : (/box$/i.test(unit) ? `${unit}es` : `${unit}s`);
        return `${sign}${quantityFormat(packs)} ${unitLabel} (${sign}${quantityFormat(absolutePieces)} pc)`;
    }
    return `${sign}${quantityFormat(absolutePieces)} pc`;
};

const CompletedShopOrderTransaction = () => {


    const { id } = useParams();

    useEffect(() => {
        fetchShopOrderTransaction(id);
        fetchShopOrderDTO(id);
        fetchPaymentTypeByShopTransactionIdV2(id);
        fetchOrderMovementHistory(id);
    }, []);

    const [orderShop, setOrderShop] = useState({
        id: 0,
        shop_transaction_id: id,
        branch_stock_transaction_id: 0,
        product_id: 0,
        shop_order_quantity: 0,
        shop_order_price: 0,
        shop_order_total_price: 0,
        created_at: ''
    });

    const [modeOfPaymentDTO, setModeOfPaymentDTO] = useState({
        data: [],
        code: ''
    });

    const [shopOrderTransaction, setShopOrderTransaction] = useState({
        id: 0,
        shop_id: 0,
        shop_order_transaction_total_quantity: 0,
        shop_order_transaction_total_price: 0,
        requestor: 0,
        checker: 0,
        requestor_name: '',
        status: 0,
        checker_name: '',
        created_at: '',
        updated_at: ''
    });

    const steps = [
        'Created Transaction Details',
        'Add Product Orders',
        'Finalize Orders',
    ];

    const TAX_RATE = 0.12;

    function ccyFormat(num) {
        return `${Number(num || 0).toFixed(2)}`;
    }

    const formatCentralPaymentDate = (value) => {
        if (!value) return '-';
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return value;
        return new Intl.DateTimeFormat('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
        }).format(parsed);
    };


    const [invoiceSubtotal, setinvoiceSubtotal] = useState(0);
    const [invoiceTaxes, setinvoiceTaxes] = useState(0);
    const [invoiceTotal, setinvoiceTotal] = useState(0);

    const [orderList, setOrderList] = useState([]);

    const [orderSupplierTransaction, setOrderSupplierTransaction] = useState({
        id: 0,
        supplier_name: '',
        supplier_id: 0,
        withTax: 0,
        status: '',
        total_transaction_price: 0,
        order_date: '',
        created_at: '',
        updated_at: ''
    });

    const [orderShopDTO, setOrderShopDTO] = useState({
        shopOrderTransaction: {},
        shopOrderList: [],
        cancelledShopOrderList: []
    });
    const [orderMovements, setOrderMovements] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);


    const [message, setMessage] = useState(false);

    const fetchPaymentTypeByShopTransactionIdV2 = async (id) => {
        await ModeOfPaymentService.fetchPaymentTypeByShopTransactionIdV2(id)
            .then(async response => {
                const paymentSummary = response.data || {};
                const legacyPayments = Array.isArray(paymentSummary.data) ? paymentSummary.data : [];

                if (legacyPayments.length > 0) {
                    setModeOfPaymentDTO({
                        ...paymentSummary,
                        data: legacyPayments,
                        total_payment: Number(paymentSummary.total_payment || 0),
                    });
                    return;
                }

                try {
                    const centralSummary = await CentralCustomerPaymentService.summary(Number(String(id).split("+")[0]));
                    const centralPayments = (centralSummary.data || [])
                        .filter((payment) => ['posted', 'voided'].includes(payment.status))
                        .flatMap((payment) => (payment.lines || []).map((line) => ({
                            id: `central-${payment.id}-${line.id}`,
                            account_label: centralCustomerPaymentLabel(line),
                            created_at: payment.payment_date,
                            amount: line.amount,
                            confirmed_at: line.confirmed_at,
                            is_central: true,
                            is_voided: payment.status === 'voided',
                        })));
                    const centralRefunds = (centralSummary.refunds || [])
                        .filter((refund) => refund.status === 'posted')
                        .map((refund) => ({
                            id: `refund-${refund.id}`,
                            account_label: centralCustomerPaymentLabel({
                                financial_account: refund.financial_account,
                                payment_method: refund.payment_method,
                            }),
                            created_at: refund.refund_date,
                            amount: -Number(refund.amount || 0),
                            is_central: true,
                            is_refund: true,
                        }));

                    const creditPayments = (centralSummary.customer_credit_entries || []).map((credit) => ({
                        id: `customer-credit-${credit.id}`,
                        account_label: 'Customer Credit',
                        created_at: credit.payment_date,
                        amount: Number(credit.amount),
                        is_central: true,
                    }));

                    setModeOfPaymentDTO({
                        ...centralSummary,
                        data: [...centralPayments, ...creditPayments, ...centralRefunds],
                        total_payment: Number(centralSummary.total_payment || 0),
                        is_central: true,
                    });
                } catch (centralError) {
                    console.log("Unable to load Central Accounting payments", centralError);
                    setModeOfPaymentDTO({
                        ...paymentSummary,
                        data: [],
                        total_payment: Number(paymentSummary.total_payment || 0),
                    });
                }
                console.log('balance', response.data)

            })
            .catch(e => {
                console.log("error", e)
            });
    }




    const fetchShopOrderTransaction = async (id) => {

        var valueParam = id.split("+");
        console.log('pieces', valueParam);
        console.log('date', valueParam[1]);

        if (valueParam[1] === '') {
            console.log('empty');
        } else {
            console.log('non empty');
        }
        await ShopOrderTransactionService.fetchShopOrderTransaction(id)
            .then(response => {
                console.log('fetchShopOrderTransaction', response.data)
                setShopOrderTransaction(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });
    }

    const fetchShopOrderDTO = async (id) => {
        await ShopOrderService.fetchShopOrderDTO(id)
            .then(response => {
                setOrderShopDTO({
                    ...response.data,
                    shopOrderList: response.data.shopOrderList || [],
                    cancelledShopOrderList: response.data.cancelledShopOrderList || [],
                });
                const totalPrice = response.data.shopOrderTransaction.shop_order_transaction_total_price;
                const subtotal = totalPrice / (1 + TAX_RATE);

                setinvoiceSubtotal(subtotal);
                setinvoiceTaxes(totalPrice - subtotal);
                setinvoiceTotal(totalPrice);
            })
            .catch(e => {
                console.log("error", e)
            });
    }

    const fetchOrderMovementHistory = async (orderId) => {
        setHistoryLoading(true);
        try {
            const transactionId = Number(String(orderId).split('+')[0]);
            const response = await InventoryService.getMovements({
                source_shop_transaction_id: transactionId,
                all_dates: 1,
                per_page: 200,
            });
            setOrderMovements(response.data?.data || []);
        } catch (error) {
            setOrderMovements([]);
        } finally {
            setHistoryLoading(false);
        }
    };


    const updateShopOrderTransactionStatus = async (event) => {
        event.preventDefault();
        setShopOrderTransaction({
            ...shopOrderTransaction,
            status: 1,
        });

        ShopOrderTransactionService.updateShopOrderTransactionStatusV2(shopOrderTransaction.id, shopOrderTransaction)
            .then(response => {
                setMessage(true);
            })
            .catch(e => {
                console.log(e);
            });
    }



    return (
        <Box sx={{ bgcolor: '#f6f7f9', minHeight: '100vh', py: { xs: 2, md: 4 } }}>
            <Box sx={{ width: 'min(1280px, calc(100% - 32px))', mx: 'auto' }}>
                {message &&
                    <Stack sx={{ mb: 2 }} spacing={2}>
                        <Alert variant="filled" severity="success">
                            Successfully updated.
                        </Alert>
                    </Stack>

                }

                <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden', mb: 2.5 }}>
                    <Box sx={{ bgcolor: '#2f201b', color: '#fff', px: { xs: 2, md: 3 }, py: 2.5 }}>
                        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                                <Box sx={{ bgcolor: 'rgba(255,255,255,.14)', borderRadius: 1, p: 1, display: 'flex' }}>
                                    <ReceiptLongIcon />
                                </Box>
                                <Box>
                                    <Typography variant="overline" sx={{ color: '#f3c58b', letterSpacing: 0 }}>Completed Transaction</Typography>
                                    <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
                                        {shopOrderTransaction.shop_name || 'Shop Order'}
                                    </Typography>
                                </Box>
                            </Stack>
                            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                                <Chip
                                    icon={<CheckCircleIcon />}
                                    label="Completed"
                                    size="small"
                                    sx={{ bgcolor: '#dcfce7', color: '#166534', fontWeight: 700 }}
                                />
                                <Chip
                                    label={shopOrderTransaction.created_at || '-'}
                                    size="small"
                                    sx={{ bgcolor: 'rgba(255,255,255,.14)', color: '#fff' }}
                                />
                            </Stack>
                        </Stack>
                    </Box>

                    <Box sx={{ px: { xs: 2, md: 3 }, py: 2.5 }}>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                                gap: 2,
                            }}
                        >
                            <Box>
                                <Typography variant="caption" color="text.secondary">Shop</Typography>
                                <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.shop_name || '-'}</Typography>
                            </Box>
                            {shopOrderTransaction.checker != 0 ?
                                <>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Checker</Typography>
                                        <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.checker_name || '-'}</Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Requestor</Typography>
                                        <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.requestor_name || '-'}</Typography>
                                    </Box>
                                </>
                                :
                                <>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Customer</Typography>
                                        <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.requestor_name || '-'}</Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Sales Representative</Typography>
                                        <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.sr_name || '-'}</Typography>
                                    </Box>
                                </>
                            }
                            <Box>
                                <Typography variant="caption" color="text.secondary">Total Quantity</Typography>
                                <Typography sx={{ fontWeight: 700 }}>{shopOrderTransaction.shop_order_transaction_total_quantity || 0}</Typography>
                            </Box>
                        </Box>
                    </Box>
                </Paper>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' }, gap: 2.5, alignItems: 'start' }}>
                    <Stack spacing={2.5}>
                        {shopOrderTransaction.checker == 0 &&
                            <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                                <Box sx={{ px: { xs: 2, md: 3 }, py: 2, borderBottom: '1px solid #e5e7eb' }}>
                                    <Stack direction="row" spacing={1.25} alignItems="center">
                                        <PaymentIcon color="primary" />
                                        <Typography variant="h6" sx={{ fontWeight: 800 }}>Payments</Typography>
                                    </Stack>
                                </Box>
                                <TableContainer>
                                    <Table sx={{ minWidth: 640 }} aria-label="payment table">
                                        <TableHead>
                                            <TableRow sx={{ bgcolor: '#fafafa' }}>
                                                <TableCell sx={{ fontWeight: 800 }}>Account</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 800 }}>Date</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 800 }}>Amount</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {modeOfPaymentDTO.data.map((row) => (
                                                <TableRow key={row.id} hover>
                                                    <TableCell>
                                                        {row.is_central ? row.account_label : formatPaymentLabel(row)}
                                                        {row.is_voided && (
                                                            <Typography variant="caption" display="block" color="error.main">
                                                                Voided
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        <Typography
                                                            component="span"
                                                            sx={{ color: shopOrderTransaction.date != row.created_at ? '#b45309' : 'text.primary' }}
                                                        >
                                                            {row.is_central ? formatCentralPaymentDate(row.created_at) : row.created_at}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell align="right">{ccyFormat(row.amount)}</TableCell>
                                                </TableRow>
                                            ))}
                                            <TableRow sx={{ bgcolor: '#fafafa' }}>
                                                <TableCell colSpan={2} sx={{ fontWeight: 800 }}>Total Paid</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 800 }}>PHP {ccyFormat(modeOfPaymentDTO.total_payment)}</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Paper>
                        }

                        <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                            <Box sx={{ px: { xs: 2, md: 3 }, py: 2, borderBottom: '1px solid #e5e7eb' }}>
                                <Stack direction="row" spacing={1.25} alignItems="center">
                                    <StorefrontIcon color="primary" />
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>Ordered Products</Typography>
                                </Stack>
                            </Box>
                            <TableContainer>
                                <Table sx={{ minWidth: 760 }} aria-label="products table">
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#fafafa' }}>
                                            <TableCell sx={{ fontWeight: 800 }}>Product</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Qty.</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Unit</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Discount</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Sum</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {orderShopDTO.shopOrderList.map((row) => (
                                            <TableRow key={row.id} hover>
                                                <TableCell sx={{ fontWeight: 600 }}>{row.product_name}</TableCell>
                                                <TableCell align="right">{row.shop_order_quantity}</TableCell>
                                                <TableCell align="right">{ccyFormat(row.shop_order_price)}</TableCell>
                                                <TableCell align="right">{row.discount == 'PERCENTAGE' ? ccyFormat(row.discount_percentage) + '%' + ', ' + '-' + ccyFormat(row.discount_amount) : row.discount == 'AMOUNT' ? '-' + ccyFormat(row.discount_amount) : '-'}</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700 }}>{ccyFormat(row.shop_order_total_price)}</TableCell>
                                            </TableRow>
                                        ))}
                                        {orderShopDTO.shopOrderList.length === 0 &&
                                            <TableRow>
                                                <TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                                                    No products found.
                                                </TableCell>
                                            </TableRow>
                                        }
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>

                        <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                            <Box sx={{ px: { xs: 2, md: 3 }, py: 2, borderBottom: '1px solid #e5e7eb' }}>
                                <Stack direction="row" spacing={1.25} alignItems="center">
                                    <HistoryRoundedIcon sx={{ color: '#b45309' }} />
                                    <Box>
                                        <Typography variant="h6" sx={{ fontWeight: 800 }}>Order History</Typography>
                                        <Typography variant="body2" color="text.secondary">Stock movements retained for edits and product cancellations.</Typography>
                                    </Box>
                                </Stack>
                            </Box>
                            <TableContainer>
                                <Table sx={{ minWidth: 920 }} size="small" aria-label="order edit history">
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#f8fafc' }}>
                                            <TableCell sx={{ fontWeight: 800 }}>Date</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Product</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Type</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Details</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Change</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Piece Balance</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>User</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {orderMovements.map((movement) => (
                                            <TableRow key={movement.id} hover>
                                                <TableCell>{movement.occurred_at ? new Date(movement.occurred_at).toLocaleString() : '—'}</TableCell>
                                                <TableCell sx={{ fontWeight: 600 }}>{movement.product_name}</TableCell>
                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        label={String(movement.movement_type || '').replaceAll('_', ' ')}
                                                        color={Number(movement.quantity_change_pc) < 0 ? 'error' : 'success'}
                                                        variant="outlined"
                                                    />
                                                </TableCell>
                                                <TableCell>{movementDetail(movement)}</TableCell>
                                                <TableCell sx={{ fontWeight: 700, color: Number(movement.quantity_change_pc) < 0 ? 'error.main' : 'success.main' }}>{movementChange(movement)}</TableCell>
                                                <TableCell>{quantityFormat(movement.quantity_before_pc)} → <b>{quantityFormat(movement.quantity_after_pc)} pc</b></TableCell>
                                                <TableCell>{movement.user_name || 'System'}</TableCell>
                                            </TableRow>
                                        ))}
                                        {!historyLoading && orderMovements.length === 0 && (
                                            <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>No edit history recorded for this order.</TableCell></TableRow>
                                        )}
                                        {historyLoading && (
                                            <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Loading order history…</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>

                        <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                            <Box sx={{ px: { xs: 2, md: 3 }, py: 2, borderBottom: '1px solid #e5e7eb' }}>
                                <Stack direction="row" spacing={1.25} alignItems="center">
                                    <DeleteOutlineIcon color="error" />
                                    <Box>
                                        <Typography variant="h6" sx={{ fontWeight: 800 }}>Cancelled Product History</Typography>
                                        <Typography variant="body2" color="text.secondary">Deleted products remain available as permanent audit records.</Typography>
                                    </Box>
                                </Stack>
                            </Box>
                            <TableContainer>
                                <Table sx={{ minWidth: 820 }} size="small" aria-label="cancelled product history">
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#f8fafc' }}>
                                            <TableCell sx={{ fontWeight: 800 }}>Product</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Qty.</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Cancelled</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Cancelled By</TableCell>
                                            <TableCell sx={{ fontWeight: 800 }}>Reason</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800 }}>Original Total</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {orderShopDTO.cancelledShopOrderList.map((row) => (
                                            <TableRow key={row.id} hover>
                                                <TableCell><Typography sx={{ fontWeight: 600 }}>{row.product_name}</Typography><Typography variant="caption" color="text.secondary">{row.unit}</Typography></TableCell>
                                                <TableCell align="right">{row.shop_order_quantity}</TableCell>
                                                <TableCell>{row.cancelled_at ? new Date(row.cancelled_at).toLocaleString() : '—'}</TableCell>
                                                <TableCell>{row.cancelled_by_name || 'Unknown'}</TableCell>
                                                <TableCell>{row.cancellation_reason || 'Product cancelled from order'}</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700 }}>{ccyFormat(row.shop_order_total_price)}</TableCell>
                                            </TableRow>
                                        ))}
                                        {orderShopDTO.cancelledShopOrderList.length === 0 && (
                                            <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No cancelled products for this order.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Stack>

                    <Paper elevation={0} sx={{ borderRadius: 1, border: '1px solid #e5e7eb', overflow: 'hidden', position: { lg: 'sticky' }, top: { lg: 24 } }}>
                        <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid #e5e7eb' }}>
                            <Typography variant="h6" sx={{ fontWeight: 800 }}>Order Summary</Typography>
                        </Box>
                        <Stack spacing={1.75} sx={{ p: 2.5 }}>
                            <Stack direction="row" justifyContent="space-between" spacing={2}>
                                <Typography color="text.secondary">Subtotal</Typography>
                                <Typography sx={{ fontWeight: 700 }}>PHP {ccyFormat(invoiceSubtotal)}</Typography>
                            </Stack>
                            <Stack direction="row" justifyContent="space-between" spacing={2}>
                                <Typography color="text.secondary">Tax ({`${(TAX_RATE * 100).toFixed(2)}%`})</Typography>
                                <Typography sx={{ fontWeight: 700 }}>PHP {ccyFormat(invoiceTaxes)}</Typography>
                            </Stack>
                            <Divider />
                            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                                <Typography sx={{ fontWeight: 800 }}>Grand Total</Typography>
                                <Typography variant="h5" sx={{ fontWeight: 900 }}>PHP {ccyFormat(invoiceTotal)}</Typography>
                            </Stack>
                        </Stack>
                    </Paper>
                </Box>
            </Box>
        </Box >
    )

}

export default CompletedShopOrderTransaction



