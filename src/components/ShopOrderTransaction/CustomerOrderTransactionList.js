import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from 'react-bootstrap';
import { Link } from "react-router-dom";
import ShopOrderTransactionService from "./ShopOrderTransactionService";
import CustomerService from "../Customer/CustomerService";
import ExpensesService from "../Expenses/ExpensesService";
import ExpenseTransactionService from "../ExpensesV2/ExpenseTransactionService";
import ShopService from "../Shop/ShopService";
import DiscountService from "../OtherService/DiscountService";
import DeliveryCustomerService from "../OtherService/DeliveryCustomerService";
import SpoilageService from "../Spoilage/SpoilageService";
import UserService from '../User/UserService.service'
import { styled } from '@mui/material/styles';
import { Form } from 'react-bootstrap';
import Checkbox from '@mui/material/Checkbox';
import Badge from '@mui/material/Badge';
import CircularProgress from '@mui/material/CircularProgress';

import DeleteIcon from '@mui/icons-material/Delete';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import UpdateIcon from '@mui/icons-material/Update';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography'
import Modal from '@mui/material/Modal';
import PageviewIcon from '@mui/icons-material/Pageview';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import moment from "moment";
import { getPrimaryTransactionVipCustomer, getTransactionVipCustomers, getTransactionVipCustomerNames } from "./shopOrderTransactionVipHelpers";
import { getTransactionCategoryTags } from "./shopOrderTransactionTagHelpers";
import { formatPaymentLabel, getPaymentLabelParts } from "./shopOrderPaymentHelpers";
import CentralCustomerPaymentService from "../Accounting/CentralCustomerPaymentService";
import { ensureAccountingSession } from "../Accounting/accountingApi";
import { centralCustomerPaymentLabel } from "../Accounting/useCentralCustomerPaymentSummaries";
import { getAuthUserIdFromCookie } from "../User/authSession";

import LinearProgress from '@mui/material/LinearProgress';
import "./CustomerOrderTransactionList.css";

const CustomerOrderTransactionList = ({ searchByTransactionId = false }) => {
    const { id } = useParams();
    useEffect(() => {
        if (!searchByTransactionId) {
            fetchOnlineShopOrderTransactionList();
            fetchExpensesList();
        }
        fetchRequestor();
    }, []);

    const [requestorList, setRequestorList] = useState([]);
    const [search, setSearch] = useState('');
    const [transactionId, setTransactionId] = useState('');
    const [transactionIdError, setTransactionIdError] = useState('');

    const [customerOrderDate, setCustomerOrderDate] = useState({
        date: id
    });

    const [searchExpense, setSearchExpense] = useState({
        dateFrom: id,
        dateTo: id,
        approval_status: 'APPROVED'
    });


    const [role, setRole] = useState(localStorage.getItem('role_as'));
    const [showFinancialAmounts, setShowFinancialAmounts] = useState(false);


    const [expenses, setExpenses] = useState({
        data: [],
        code: '',
        message: '',
    });

    const [spoilage, setSpoilage] = useState({
        data: [],
        code: '',
        message: '',
    });

    const [discount, setDiscount] = useState({
        data: [],
        total_amount: 0,
        code: '',
        message: '',
    });

    const [discountLoss, setDiscountLoss] = useState({
        data: [],
        code: '',
        total_amount: 0,
        message: '',
    });

    const [expensesMandatory, setExpensesMandatory] = useState({
        data: [],
        code: '',
        message: '',
    });

    const [expenseV2, setExpenseV2] = useState({});

    const [shop, setShop] = useState({
        id: 0,
        shop_type_id: 0,
        shop_name: ''
    });

    const [status, setStatus] = useState(0);

    const [date, setDate] = useState('');



    const [dateToday, setDateToday] = useState({
        today: moment().format("YYYY-MM-DD")
    });

    const [shopOrderTransaction, setShopOrderTransaction] = useState({
        data: [],
        payment: [],
        code: '',
        message: '',
        total_sales: 0,
        total_paid_inside_period: 0,
        total_paid_outside_period: 0,
        total_paid_inside_period_count: 0,
        total_paid_outside_period_count: 0,
        total_received: 0,
        total_post_paid: 0,
        total_paid_outdated: 0
    });

    const [shopOrderTransactionUpdate, setShopOrderTransactionUpdate] = useState({
        checker: 0,
        id: 0,
        profit: 0,
        requestor: 0,
        requestor_name: 0,
        shop_name: 0,
        shop_order_transaction_total_price: 0,
        shop_order_transaction_total_quantity: '',
        shop_type_id: 0,
        status: 3,
        created_at: '',
        updated_at: ''
    });


    const [shopOrderTransactionUpdateModal, setShopOrderTransactionUpdateModal] = useState({
        id: 0,
        profit: 0,
        requestor: 0,
        requestor_name: 0,
        shop_name: 0,
        shop_order_transaction_total_price: 0,
        shop_order_transaction_total_quantity: '',
        shop_type_id: 0,
        rider_name: '',
        pick_up: 0,
        status: 0,
        date: '',
        created_at: '',
        updated_at: ''
    });

    const [pickUpModal, setPickUpModal] = useState({
        id: 0,
        first_name: '',
        last_name: '',
        contact_number: '',
        preparer_id: 0,
        checker_id: 0,
        dispatcher_id: 0,
        email: '',
        address: '',
        store_name: '',
        date: '',
        customer_id: 0,
        is_pickup: 0,
    });

    const [deliveryModal, setDeliveryModal] = useState({
        id: 0,
        shop_order_transaction_id: 0,
        name: '',
        date: '',
        note: '',
        contact_number: '',
        address: '',
        driver_id: '',
        helper_id: '',
        status: 0,
        address: ''
    });

    const [shopOrderTransactionList, setShopOrderTransactionList] = useState([]);
    const [accountingSummaries, setAccountingSummaries] = useState({});
    const [accountingPaymentsLoading, setAccountingPaymentsLoading] = useState(false);
    const [accountingPaymentsError, setAccountingPaymentsError] = useState("");
    const accountingRequest = useRef(0);
    const [overpaymentsByTransactionId, setOverpaymentsByTransactionId] = useState({});

    const [submitLoadingAdd, setSubmitLoadingAdd] = useState(false);
    const [submitLoadingReport, setSubmitLoadingReport] = useState(false);
    const [isAddDisabled, setIsAddDisabled] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [formErrorsPickUp, setFormErrorsPickup] = useState({});
    const [formDeliveryErrors, setFormDeliveryErrors] = useState({});

    const [isDeliveryDisabled, setIsDeliveryDisabled] = useState(false);
    const [submitDeliveryLoadingDisabled, setSubmitDeliveryLoadingDisabled] = useState(false);

    const fetchAccountingSummaries = async (transactions = []) => {
        const requestId = ++accountingRequest.current;
        const orderIds = transactions
            .map((transaction) => Number(transaction.id))
            .filter((orderId) => Number.isInteger(orderId) && orderId > 0);

        setAccountingSummaries({});
        setAccountingPaymentsError("");
        setAccountingPaymentsLoading(orderIds.length > 0);
        if (orderIds.length === 0) return;

        try {
            const token = await ensureAccountingSession();
            if (!token) throw new Error("Sign in to load Central Accounting payments.");

            const summaries = await CentralCustomerPaymentService.summaries(orderIds);
            if (requestId === accountingRequest.current) setAccountingSummaries(summaries);
        } catch (error) {
            if (requestId === accountingRequest.current) {
                setAccountingPaymentsError(error.response?.data?.message || error.message || "Unable to load Central Accounting payments.");
            }
        } finally {
            if (requestId === accountingRequest.current) setAccountingPaymentsLoading(false);
        }
    };




    const fetchOnlineShopOrderTransactionList = () => {

        fetchOnlineShopOrderOverpaymentList();

        if (searchByTransactionId) {
            if (!/^\d+$/.test(String(transactionId)) || Number(transactionId) < 1) {
                setTransactionIdError('Enter a positive transaction ID.');
                return;
            }

            setSubmitLoadingAdd(true);
            setIsAddDisabled(true);
            setTransactionIdError('');
            ShopOrderTransactionService.fetchOnlineShopOrderTransactionListByIdV2(Number(transactionId))
                .then(response => {
                    setShopOrderTransaction(response.data);
                    fetchAccountingSummaries(response.data?.data || []);
                    const transactionDate = response.data?.data?.[0]?.date;
                    if (transactionDate) {
                        setCustomerOrderDate(current => ({ ...current, date: moment(transactionDate).format('YYYY-MM-DD') }));
                    }
                })
                .catch(error => {
                    setShopOrderTransaction(current => ({ ...current, data: [], total_count: 0 }));
                    setTransactionIdError(
                        error.response?.status === 404
                            ? `Transaction #${transactionId} was not found.`
                            : (error.response?.data?.message || 'Unable to search for this transaction.')
                    );
                })
                .finally(() => {
                    setSubmitLoadingAdd(false);
                    setIsAddDisabled(false);
                });
            return;
        }

        let newDate = new Date().toLocaleDateString();
        let nDate = newDate.replaceAll("/", "-");
        console.log('nDate', nDate);
        console.log('role_as: ', localStorage.getItem('role_as'));
        console.log("customerOrderDate :", customerOrderDate)
        // console.log('date', new Date().toLocaleDateString().replace("/", "-"));
        ShopOrderTransactionService.fetchOnlineShopOrderTransactionListV2({ date: customerOrderDate.date })
            .then(response => {
                console.log("fetchOnlineShopOrderTransactionList :", response.data)
                // setShopOrderTransactionList(response.data);
                setShopOrderTransaction(response.data);
                fetchAccountingSummaries(response.data?.data || []);
            })
            .catch(e => {
                console.log("error", e)

            });
    }

    const fetchOnlineShopOrderOverpaymentList = () => {
        ShopOrderTransactionService.fetchOnlineShopOrderOverpaymentListV2()
            .then(response => {
                const overpayments = Array.isArray(response.data?.data) ? response.data.data : [];
                setOverpaymentsByTransactionId(overpayments.reduce((indexedOverpayments, overpayment) => {
                    indexedOverpayments[String(overpayment.transaction_id)] = overpayment;
                    return indexedOverpayments;
                }, {}));
            })
            .catch(error => {
                setOverpaymentsByTransactionId({});
                console.log("Unable to load online order overpayments", error);
            });
    }

    const fetchRequestor = () => {
        UserService.fetchUserList()
            .then(response => {
                setRequestorList(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });
    }

    const fetchExpensesList = () => {
        ExpensesService.fetchExpensesTransactionToday(customerOrderDate.date)
            .then(response => {
                setExpenses(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });

        ExpensesService.fetchExpensesMandatoryToday(customerOrderDate.date)
            .then(response => {
                setExpensesMandatory(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });

        ExpenseTransactionService.getTotalExpense(searchExpense)
            .then(response => {
                setExpenseV2(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });



        ShopService.fetchShopCurrent()
            .then(response => {
                setShop(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });

        SpoilageService.fetchSpoilageToday(customerOrderDate.date)
            .then(response => {
                setSpoilage(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });

        DiscountService.fetchDiscountReport(dateToday)
            .then(response => {
                setDiscount(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });

        DiscountService.fetchDiscountLossReport(dateToday)
            .then(response => {
                setDiscountLoss(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });



    }

    const [deleteOpenModal, setDeleteOpenModal] = React.useState(false);

    const handleDeleteCloseModal = () => {
        setDeleteOpenModal(false);
    };

    const [deleteId, setDeleteId] = useState(0)
    const openDelete = (id) => {
        console.log('delete', id);
        setDeleteId(id)
        setDeleteOpenModal(true);
    }



    const deleteOrderTransaction = (deleteId, e) => {
        setSubmitLoading(true);
        console.log("deleteId", deleteId);
        DeliveryCustomerService.deleteTransaction(deleteId)
            .then(response => {
                setSubmitLoading(false);
                setOpen(false);
                setDeleteOpenModal(false);
                window.scrollTo(0, 0);
                // setValidator({
                //     severity: 'success',
                //     message: 'Successfuly Deleted!',
                //     isShow: true,
                // });
                fetchOnlineShopOrderTransactionList();
                // window.location.reload();
            })
            .catch(e => {
                console.log('error', e);
            });
    }

    const [submitOpenModal, setSubmitOpenModal] = React.useState(false);
    const [submitLoading, setSubmitLoading] = useState(false);


    const handleSubmitCloseModal = () => {
        setSubmitOpenModal(false);
    };

    const deleteShopOrderTransaction = (shopOrderTransactions) => {

        console.log('shopOrderTransaction', shopOrderTransactions);

        setShopOrderTransactionUpdate({
            id: shopOrderTransactions.id,
            status: 3,
            cancellation_reason: 'Customer order cancelled',
        });
        setSubmitOpenModal(true);

    }

    const updateShopOrderTransactionStatus = async (event) => {
        event.preventDefault();
        setSubmitLoading(true);

        ShopOrderTransactionService.cancel(shopOrderTransactionUpdate.id, {
            ...shopOrderTransactionUpdate,
            user_id: Number(getAuthUserIdFromCookie()) || null,
        })
            .then(response => {
                setSubmitLoading(false);
                setSubmitOpenModal(false);
                fetchOnlineShopOrderTransactionList();
            })
            .catch(e => {
                console.log(e);
            });
    }

    const Div = styled('div')(({ theme }) => ({
        ...theme.typography.button,
        backgroundColor: theme.palette.background.paper,
        fontSize: "2rem",
        padding: theme.spacing(1),
        textAlign: "center",
    }));
    // const onChangeInput = (e) => {
    //     console.log("status", e.target.value);
    //     setStatus(e.target.value);
    // }

    const onChangeInput = (e) => {
        setCustomerOrderDate({ ...customerOrderDate, [e.target.name]: e.target.value });
        setDateToday({ today: e.target.value })
    }

    const validate = (values) => {
        const errors = {};
        if (customerOrderDate.date.length == 0) {
            errors.date = "Status Type is Required!";
        }

        return errors;
    }

    const saveOrderTransaction = () => {
        if (searchByTransactionId) {
            fetchOnlineShopOrderTransactionList();
            return;
        }
        console.log('status: ', customerOrderDate);
        console.log("count: ", Object.keys(validate(customerOrderDate)).length);
        console.log("validate: ", validate(customerOrderDate));
        setFormErrors(validate(customerOrderDate));
        if (Object.keys(validate(customerOrderDate)).length > 0) {
            console.log("Has Validation: ");

        } else {
            console.log("Ready for saving: ");
            setSubmitLoadingAdd(true);
            setIsAddDisabled(true);
            // ShopOrderTransactionService.fetchOnlineShopOrderTransactionListByStatus(customerOrderDate)
            ShopOrderTransactionService.fetchOnlineShopOrderTransactionListV2({ date: customerOrderDate.date })
                .then(response => {
                    console.log("data: ", response.data);
                    setShopOrderTransaction(response.data);
                    fetchOnlineShopOrderOverpaymentList();
                    fetchExpensesList();
                    setSubmitLoadingAdd(false);
                    setIsAddDisabled(false);
                })
                .catch(e => {
                    console.log("error", e)
                    setSubmitLoadingAdd(false);
                    setIsAddDisabled(false);
                });
        }
    }

    const sendReport = () => {
        console.log('Sending report: ', shopOrderTransaction);
        setSubmitLoadingReport(true);
        setIsAddDisabled(true);

        if (shop.shop_type_id == 4) {
            ShopService.sendReport(shopOrderTransaction)
                .then(response => {
                    console.log("data: ", response.data);
                    setSubmitLoadingReport(false);
                    setIsAddDisabled(false);
                })
                .catch(e => {
                    console.log("error", e)
                    setSubmitLoadingReport(false);
                    setIsAddDisabled(false);
                });
        } else if (shop.shop_type_id == 3) {
            ShopService.sendReport(shopOrderTransaction)
                .then(response => {
                    console.log("data: ", response.data);
                    setSubmitLoadingReport(false);
                    setIsAddDisabled(false);
                })
                .catch(e => {
                    console.log("error", e)
                    setSubmitLoadingReport(false);
                    setIsAddDisabled(false);
                });

        }
    }

    const [open, setOpen] = React.useState(false);

    const handleOpen = (id, e) => {
        console.log('e', id);
        fetchTransaction(id);
        setOpen(true);
    }

    const handleClose = () => setOpen(false);

    const handleCloseRider = () => setOpenRider(false);




    const [openRider, setOpenRider] = React.useState(false);

    const disabledPickUp =
        !pickUpModal?.checker_id ||
        !pickUpModal?.dispatcher_id ||
        !pickUpModal?.preparer_id;

    const handleClosePickUp = () => setOpenPickUp(false);
    const [openPickUp, setOpenPickUp] = React.useState(false);

    const [openDelivery, setOpenDelivery] = React.useState(false);
    const hanldeCloseDelivery = () => setOpenDelivery(false);

    const handleOpenDelivery = (id, e) => {
        console.log('e', id);
        fetchDelivery(id);
        setOpenDelivery(true);
    }

    const handleOpenRider = (id, e) => {
        console.log('e', id);
        fetchTransaction(id);
        setOpenRider(true);
    }

    const handleOpenPickUp = (id, e) => {
        console.log('e', id);
        fetchTransactionPickUp(id);
        setOpenPickUp(true);
    }

    const fetchTransactionPickUp = async (id) => {
        await ShopOrderTransactionService.fetchCustomerDetails(id)
            .then(response => {
                console.log('response.data', response.data);
                setPickUpModal(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });
    }

    const fetchTransaction = async (id) => {
        await ShopOrderTransactionService.get(id)
            .then(response => {
                setShopOrderTransactionUpdateModal(response.data);
            })
            .catch(e => {
                console.log("error", e)
            });
    }

    const fetchDelivery = async (shop_order_transaction_id) => {
        await Promise.all([
            DeliveryCustomerService.fetchDeliveryById(shop_order_transaction_id),
            ShopOrderTransactionService.fetchCustomerDetails(shop_order_transaction_id)
        ])
            .then(([deliveryResponse, customerResponse]) => {
                if (JSON.stringify(deliveryResponse.data) === '{}') {
                    const customer = customerResponse.data || {};
                    const customerName = customer.name || customer.requestor_name || [customer.first_name, customer.last_name].filter(Boolean).join(' ');
                    setDeliveryModal({
                        shop_order_transaction_id: shop_order_transaction_id,
                        id: 0,
                        name: customerName || '',
                        date: '',
                        note: '',
                        contact_number: customer.contact_number || '',
                        address: customer.address || '',
                        driver_id: '',
                        helper_id: '',
                        status: 0,
                    });
                } else {
                    setDeliveryModal(deliveryResponse.data);
                }
            })
            .catch(e => {
                console.log("error", e)
            });
    }


    const validatePickUp = (values) => {
        const errors = {};
        if (pickUpModal.last_name == null || pickUpModal.last_name.length == 0) {
            errors.last_name = "Last Name is Required!";
        }

        // if (pickUpModal.address == null || pickUpModal.address.length == 0) {
        //     errors.address = "Address is Required!";
        // }
        // if (pickUpModal.contact_number == null || pickUpModal.contact_number.length == 0) {
        //     errors.contact_number = "Contact Number is Required!";
        // }
        // if (pickUpModal.store_name.length == 0) {
        //     errors.store_name = "Store Name is Required!";
        // }
        return errors;
    }

    const updatePickUp = () => {
        console.log('status: ', pickUpModal);
        console.log("count: ", Object.keys(validatePickUp(pickUpModal)).length);
        console.log("validate: ", validatePickUp(pickUpModal));
        setFormErrorsPickup(validatePickUp(pickUpModal));
        if (Object.keys(validatePickUp(pickUpModal)).length > 0) {
            console.log("Has Validation: ");
        } else {
            ShopOrderTransactionService.pickUpAndCustomerUpdate(pickUpModal)
                .then(response => {
                    fetchOnlineShopOrderTransactionList();
                    setOpen(false);
                    setOpenRider(false);
                    setOpenPickUp(false);
                })
                .catch(e => {
                    console.log(e);
                });
        }
    }

    const updateDate = () => {
        ShopOrderTransactionService.update(shopOrderTransactionUpdateModal.id, shopOrderTransactionUpdateModal)
            .then(response => {
                fetchOnlineShopOrderTransactionList();
                setOpen(false);
                setOpenRider(false);
                setOpenPickUp(false);
            })
            .catch(e => {
                console.log(e);
            });
    }

    const validateDelivery = (values) => {
        const errors = {};
        if (Number(values.status) === 1) {
            if (!String(values.name || '').trim()) errors.name = "Name is Required!";
            if (!String(values.address || '').trim()) errors.address = "Address is Required!";
            if (!String(values.contact_number || '').trim()) errors.contact_number = "Contact Number is Required!";
            if (!String(values.note || '').trim()) errors.note = "Note is Required!";
            if (!String(values.date || '').trim()) errors.date = "Date is Required!";
            if (!values.driver_id) errors.driver_id = "Driver is Required!";
            if (!values.helper_id) errors.helper_id = "Helper is Required!";
        }

        return errors;
    }

    const updateDelivery = () => {
        console.log('status: ', deliveryModal);
        console.log("count: ", Object.keys(validateDelivery(deliveryModal)).length);
        console.log("validate: ", validateDelivery(deliveryModal));
        setFormDeliveryErrors(validateDelivery(deliveryModal));
        if (Object.keys(validateDelivery(deliveryModal)).length > 0) {
            console.log("Has Validation: ");
        } else {
            console.log("Ready for saving: ");
            setSubmitDeliveryLoadingDisabled(true);
            setIsDeliveryDisabled(true);
            DeliveryCustomerService.create(deliveryModal)
                .then(response => {
                    fetchOnlineShopOrderTransactionList();
                    setOpenDelivery(false);
                    setSubmitDeliveryLoadingDisabled(false);
                    setIsDeliveryDisabled(false);
                })
                .catch(e => {
                    setOpenDelivery(false);
                    setSubmitDeliveryLoadingDisabled(false);
                    setIsDeliveryDisabled(false);
                    console.log(e);
                });
        }
    }
    const onChangeDelivery = (e) => {
        setDeliveryModal({ ...deliveryModal, [e.target.name]: e.target.value });
    }

    const onChangeDate = (e) => {
        setShopOrderTransactionUpdateModal({ ...shopOrderTransactionUpdateModal, [e.target.name]: e.target.value });
    }



    const onChangePaymentTypeStatus = (e) => {

        console.log("error", e.target.checked)
        if (e.target.type === 'checkbox') {
            if (e.target.checked === true) {
                setPickUpModal({ ...pickUpModal, is_pickup: 1 });
            } else {
                setPickUpModal({ ...pickUpModal, is_pickup: 0 });
            }
        } else {
            setPickUpModal({ ...pickUpModal, is_pickup: e.target.value });
        }
    }

    const onChange = (e) => {
        setPickUpModal({ ...pickUpModal, [e.target.name]: e.target.value });
    }


    const onChangeCustomer = (e) => {
        setPickUpModal({ ...pickUpModal, [e.target.name]: e.target.value });
    }

    const onChangeDeliveryStatus = (e) => {

        console.log("error", e.target.checked)
        if (e.target.type === 'checkbox') {
            if (e.target.checked === true) {
                setDeliveryModal({ ...deliveryModal, status: 1 });
            } else {
                setDeliveryModal({ ...deliveryModal, status: 0 });
            }
        }
    }

    const filterByPaid = (shopOrderTransaction2) => {
        return shopOrderTransaction2.filter(s => s.is_paid == 1);
    };


    const style = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 300,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        p: 4,
        '& .MuiTextField-root': { m: 1, width: '25ch' },
    };

    const numberFormat = (value) =>
        new Intl.NumberFormat('en-us', {
            style: 'currency',
            currency: 'PHP'
        }).format(value);

    const money = (value) => numberFormat(value || 0);

    const totalReportExpenses = expensesMandatory.total_expense || expensesMandatory.total_expenses || 0;
    const netProfit = (discountLoss.total_amount || 0) + (shopOrderTransaction.total_profit || 0) - totalReportExpenses + (spoilage.total_cost || 0);

    const paymentStatusClass = (status) => {
        if (status === 1) return "status-pill status-success";
        if (status === 2) return "status-pill status-warning";
        return "status-pill status-danger";
    };

    const paymentStatusLabel = (status) => {
        if (status === 1) return "Completed";
        if (status === 2) return "Pending";
        return "Cancelled";
    };

    const hasLegacyPayments = (transaction) => Array.isArray(transaction.mode_of_payment) && transaction.mode_of_payment.length > 0;

    const centralSummaryFor = (transaction) => accountingSummaries[String(transaction.id)];

    const centralPaymentLinesFor = (transaction) => {
        const summary = centralSummaryFor(transaction);
        if (!summary || !Array.isArray(summary.data)) return [];

        return summary.data
            .filter((payment) => payment.status === "posted")
            .flatMap((payment) => (payment.lines || []).map((line) => ({
                ...line,
                paymentId: payment.id,
            })));
    };

    const deliveryFeeFor = (transaction) => {
        const summary = centralSummaryFor(transaction);
        if (!summary || !Array.isArray(summary.data)) return null;

        const allocations = summary.data
            .filter((payment) => payment.status === "posted")
            .flatMap((payment) => Array.isArray(payment.excess_allocations) ? payment.excess_allocations : [])
            .filter((allocation) => allocation.purpose === "delivery_fee")
            .map((allocation) => ({
                ...allocation,
                remainingAmount: Math.max(0, Number(allocation.amount || 0) - Number(allocation.settled_amount || 0)),
            }))
            .filter((allocation) => allocation.remainingAmount > 0);

        if (allocations.length === 0) return null;

        return {
            amount: allocations.reduce((total, allocation) => total + allocation.remainingAmount, 0),
            provider: allocations[0].provider_name || "Delivery provider",
            status: allocations.some((allocation) => allocation.status === "partially_settled") ? "partially_settled" : "held",
            total_account: Number(summary.total_received || 0),
        };
    };

    const nonRefundableAllocatedFor = (transaction) => {
        const summary = centralSummaryFor(transaction);
        if (!summary || !Array.isArray(summary.data)) return 0;

        return summary.data
            .filter((payment) => payment.status === "posted")
            .flatMap((payment) => Array.isArray(payment.excess_allocations) ? payment.excess_allocations : [])
            .filter((allocation) => allocation.purpose !== "refundable_overpayment")
            .reduce((total, allocation) => total + Number(allocation.amount || 0), 0);
    };

    const overpaymentFor = (transaction) => {
        const summary = centralSummaryFor(transaction);
        const apiOverpayment = overpaymentsByTransactionId[String(transaction.id)];
        const totalAmount = Number(transaction.shop_order_transaction_total_price || 0);

        if (summary && summary.total_received !== undefined && summary.total_received !== null) {
            const grossTotalAccount = Number(summary.total_received || 0);
            const totalRefunded = Number(summary.total_refunded || 0);
            const nonRefundableAllocated = nonRefundableAllocatedFor(transaction);
            const remainingRefund = Math.max(
                0,
                grossTotalAccount - totalAmount - totalRefunded - nonRefundableAllocated
            );
            if (remainingRefund <= 0) return null;

            return {
                ...(apiOverpayment || {}),
                transaction_id: transaction.id,
                date: transaction.date,
                total_amount: totalAmount,
                gross_total_account: grossTotalAccount,
                total_account: Math.max(0, grossTotalAccount - totalRefunded - nonRefundableAllocated),
                total_refunded: totalRefunded,
                refund_amount: Math.round(remainingRefund * 100) / 100,
            };
        }

        const deliveryFee = deliveryFeeFor(transaction);
        const allocatedDeliveryFee = Number(deliveryFee?.amount || 0);
        if (apiOverpayment) {
            const adjustedAccount = Math.max(0, Number(apiOverpayment.total_account || 0) - allocatedDeliveryFee);
            const adjustedRefund = Math.max(0, adjustedAccount - Number(apiOverpayment.total_amount || 0));
            if (adjustedRefund <= 0) return null;

            return {
                ...apiOverpayment,
                gross_total_account: Number(apiOverpayment.total_account || 0),
                total_account: adjustedAccount,
                refund_amount: Math.round(adjustedRefund * 100) / 100,
            };
        }

        const legacyPayments = Array.isArray(transaction.mode_of_payment) ? transaction.mode_of_payment : [];
        const displayedPayments = legacyPayments.length > 0 ? legacyPayments : centralPaymentLinesFor(transaction);
        const grossTotalAccount = displayedPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0);
        const totalAccount = Math.max(0, grossTotalAccount - allocatedDeliveryFee);

        if (totalAccount <= totalAmount) return null;

        return {
            transaction_id: transaction.id,
            date: transaction.date,
            total_amount: totalAmount,
            total_account: totalAccount,
            gross_total_account: grossTotalAccount,
            refund_amount: Math.round((totalAccount - totalAmount) * 100) / 100,
        };
    };

    const centralPaymentLabelParts = (line) => {
        const account = line.financial_account || {};
        const institutionName = String(account.institution?.name || "").trim();
        let accountName = String(account.name || "").trim();

        if (institutionName && accountName.toLowerCase().startsWith(`${institutionName.toLowerCase()} - `)) {
            accountName = accountName.slice(institutionName.length + 3).trim();
        }
        if (institutionName && accountName.toLowerCase().startsWith(`${institutionName.toLowerCase()} `)) {
            accountName = accountName.slice(institutionName.length + 1).trim();
        }

        return [
            line.payment_method?.name,
            institutionName,
            accountName,
            account.masked_account_number || account.account_number,
        ].filter((value) => value !== undefined && value !== null && String(value).trim() !== "");
    };

    const centralRefundsFor = (transaction) => {
        const summary = centralSummaryFor(transaction);
        if (!Array.isArray(summary?.refunds)) return [];

        return summary.refunds.filter((refund) => refund.status === "posted");
    };

    const centralRefundDetailParts = (refund) => {
        const payoutMethod = String(refund.payout_method || refund.payment_method?.name || "")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (character) => character.toUpperCase());
        const destination = [
            payoutMethod,
            refund.destination_institution,
            refund.destination_account_name,
            refund.masked_destination_account,
        ]
            .filter((value) => value !== undefined && value !== null && String(value).trim() !== "")
            .filter((value, index, values) => values.findIndex(
                (candidate) => String(candidate).trim().toLowerCase() === String(value).trim().toLowerCase()
            ) === index)
            .join(" · ");
        const reference = refund.payout_reference || refund.reference;

        return [
            refund.recipient_name ? `To: ${refund.recipient_name}` : null,
            destination || null,
            reference ? `Ref: ${reference}` : null,
        ].filter(Boolean);
    };

    const centralFallbackPaymentLines = shopOrderTransaction.data
        .filter((transaction) => !hasLegacyPayments(transaction))
        .flatMap((transaction) => {
            const summary = centralSummaryFor(transaction);
            if (!Array.isArray(summary?.data)) return [];

            return summary.data
                .filter((payment) => payment.status === "posted")
                .flatMap((payment) => {
                    const lines = Array.isArray(payment.lines) ? payment.lines : [];
                    const lineTotal = lines.reduce((total, line) => total + Number(line.amount || 0), 0);
                    const netPayment = Math.max(0, Number(payment.amount || 0) - Number(payment.refunded_amount || 0));

                    return lines.map((line) => ({
                        ...line,
                        paymentId: payment.id,
                        paymentDate: payment.payment_date,
                        orderDate: transaction.date,
                        netAmount: lineTotal > 0 ? netPayment * (Number(line.amount || 0) / lineTotal) : 0,
                    }));
                });
        });

    const selectedReportDate = moment(customerOrderDate.date).format("YYYY-MM-DD");
    const centralCurrentLines = centralFallbackPaymentLines.filter((line) => (
        String(line.paymentDate || "").slice(0, 10) === selectedReportDate
    ));
    const centralPaymentBreakdown = Array.from(
        centralCurrentLines.reduce((breakdown, line) => {
            const key = `${line.financial_account_id || line.financial_account?.id || "account"}-${line.payment_method_id || line.payment_method?.id || "method"}`;
            const current = breakdown.get(key) || { key, line, totalAmount: 0, totalCount: 0, confirmedCount: 0 };
            current.totalAmount += Number(line.netAmount || 0);
            current.totalCount += 1;
            if (line.confirmed_at) current.confirmedCount += 1;
            breakdown.set(key, current);
            return breakdown;
        }, new Map()).values()
    ).filter((payment) => payment.totalAmount > 0);

    const sumPaymentLines = (lines) => lines.reduce((total, line) => total + line.netAmount, 0);
    const paymentCount = (lines) => new Set(lines.map(line => line.paymentId)).size;
    const isSameDayOrder = (line) => String(line.orderDate || "").slice(0, 10) === selectedReportDate;
    const centralSameDayLines = centralCurrentLines.filter(isSameDayOrder);
    const centralOtherDateLines = centralCurrentLines.filter(line => !isSameDayOrder(line));
    const centralPostLines = centralFallbackPaymentLines.filter(line =>
        isSameDayOrder(line) && String(line.paymentDate || "").slice(0, 10) > selectedReportDate
    );
    const legacyInsidePeriod = Number(shopOrderTransaction.total_paid_inside_period) || 0;
    const legacyOutsidePeriod = Number(shopOrderTransaction.total_paid_outside_period) || 0;
    const paidInsidePeriod = legacyInsidePeriod + sumPaymentLines(centralSameDayLines);
    const paidOutsidePeriod = legacyOutsidePeriod + sumPaymentLines(centralOtherDateLines);
    const paidInsidePeriodCount = (Number(shopOrderTransaction.total_paid_inside_period_count) || 0) + paymentCount(centralSameDayLines);
    const paidOutsidePeriodCount = (Number(shopOrderTransaction.total_paid_outside_period_count) || 0) + paymentCount(centralOtherDateLines);
    const totalReceived = (Number(shopOrderTransaction.total_received ?? (legacyInsidePeriod + legacyOutsidePeriod)) || 0)
        + sumPaymentLines(centralCurrentLines);
    const totalReceivedCount = paidInsidePeriodCount + paidOutsidePeriodCount;
    const totalPostPaid = (Number(shopOrderTransaction.total_post_paid ?? shopOrderTransaction.total_paid_outdated) || 0)
        + sumPaymentLines(centralPostLines);
    const legacyPaymentBreakdown = Array.isArray(shopOrderTransaction.payment) ? shopOrderTransaction.payment : [];

    const displayedPaymentStatus = (transaction) => {
        if (hasLegacyPayments(transaction) || !centralSummaryFor(transaction)?.invoice) {
            return {
                className: paymentStatusClass(transaction.status),
                label: paymentStatusLabel(transaction.status),
            };
        }

        const centralStatus = centralSummaryFor(transaction).invoice.status;
        const statuses = {
            paid: { className: "status-pill status-success", label: "Completed" },
            partially_paid: { className: "status-pill status-warning", label: "Partially Paid" },
            unpaid: { className: "status-pill status-warning", label: "Pending" },
            partially_refunded: { className: "status-pill status-warning", label: "Partial Refund" },
            refunded: { className: "status-pill status-danger", label: "Refunded" },
            cancelled: { className: "status-pill status-danger", label: "Cancelled" },
        };

        return statuses[centralStatus] || { className: "status-pill status-warning", label: centralStatus || "Pending" };
    };

    const pickupStatusClass = (isPickup) => isPickup === 1 ? "status-pill status-success" : "status-pill status-warning";

    const getCustomerKey = (transaction) => transaction.customer_id ||
        transaction.requestor_id ||
        `${transaction.requestor_name || ""}-${transaction.store_name || ""}`.toLowerCase();

    const isNewCustomer = (transaction) => (
        transaction.customer_created_date &&
        moment(transaction.customer_created_date).isValid() &&
        moment(transaction.customer_created_date).format("YYYY-MM-DD") === customerOrderDate.date
    );

    const newCustomers = Array.from(
        shopOrderTransaction.data
            .filter(isNewCustomer)
            .reduce((customers, transaction) => {
                const customerKey = getCustomerKey(transaction);
                const existingCustomer = customers.get(customerKey);

                if (existingCustomer) {
                    existingCustomer.totalSales += Number(transaction.shop_order_transaction_total_price) || 0;
                } else {
                    customers.set(customerKey, {
                        ...transaction,
                        totalSales: Number(transaction.shop_order_transaction_total_price) || 0
                    });
                }

                return customers;
            }, new Map())
            .values()
    );

    const newCustomerTotalSales = newCustomers.reduce(
        (total, customer) => total + customer.totalSales,
        0
    );

    const topSalesCustomers = Array.from(
        shopOrderTransaction.data
            .filter((transaction) => (
                Number(transaction.status) === 1 &&
                moment(transaction.date).isValid() &&
                moment(transaction.date).format("YYYY-MM-DD") === customerOrderDate.date
            ))
            .reduce((customers, transaction) => {
                const customerKey = getCustomerKey(transaction);
                const existingCustomer = customers.get(customerKey);

                if (existingCustomer) {
                    existingCustomer.totalSales += Number(transaction.shop_order_transaction_total_price) || 0;
                } else {
                    customers.set(customerKey, {
                        ...transaction,
                        totalSales: Number(transaction.shop_order_transaction_total_price) || 0
                    });
                }

                return customers;
            }, new Map())
            .values()
    )
        .sort((customerA, customerB) => customerB.totalSales - customerA.totalSales)
        .slice(0, 5);


    const searchTerm = search.trim().toLowerCase();
    const visibleTransactions = searchTerm
        ? shopOrderTransaction.data.filter((transaction) => [
            transaction.id,
            transaction.shop_name,
            transaction.requestor_name,
            transaction.store_name,
            transaction.customer_type,
            transaction.date,
            transaction.payment_status,
            transaction.delivery_status,
            transaction.pick_up_status,
            transaction.rider_status,
            transaction.shop_order_transaction_total_quantity,
            transaction.shop_order_transaction_total_price,
            getTransactionCategoryTags(transaction).join(" "),
            overpaymentFor(transaction) ? "overpayment refund needed" : "",
            deliveryFeeFor(transaction) ? "lalamove delivery fee payable" : "",
        ].some((value) => String(value ?? '').toLowerCase().includes(searchTerm)))
        : shopOrderTransaction.data;

    return (
        <div className="customer-report-page customer-report-page-yellow">
            <section className={`customer-report-hero${searchByTransactionId ? ' customer-report-search-hero' : ''}`}>
                <div>
                    <p className="customer-report-eyebrow">{searchByTransactionId ? 'Transaction lookup' : 'Daily customer order report'}</p>
                    <h1>{searchByTransactionId ? 'Search Transaction' : 'Online Orders'}</h1>
                    {!searchByTransactionId && <p className="customer-report-date">{moment(customerOrderDate.date).format("MMMM D, YYYY")}</p>}
                </div>

                {!searchByTransactionId && <label className="customer-report-amount-toggle is-secret">
                    <Checkbox
                        checked={showFinancialAmounts}
                        onChange={(event) => setShowFinancialAmounts(event.target.checked)}
                        inputProps={{ "aria-label": "Show financial amounts" }}
                    />
                    <span>{showFinancialAmounts ? "Financial report visible" : "Show financial report"}</span>
                </label>}

                <Form className={`customer-report-filter${searchByTransactionId ? ' customer-report-id-search' : ''}`}>
                    {(searchByTransactionId ? transactionIdError : formErrors.date) &&
                        <p className="customer-report-error">{searchByTransactionId ? transactionIdError : formErrors.date}</p>}
                    {searchByTransactionId ? (
                        <Form.Group controlId="transactionIdSearch">
                            <Form.Label>Transaction ID</Form.Label>
                            <Form.Control
                                type="number"
                                min="1"
                                step="1"
                                inputMode="numeric"
                                placeholder="Enter transaction ID"
                                value={transactionId}
                                onChange={(event) => {
                                    setTransactionId(event.target.value);
                                    setTransactionIdError('');
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        saveOrderTransaction();
                                    }
                                }}
                            />
                        </Form.Group>
                    ) : <>
                        <Form.Group controlId="customerOrderReportDate">
                            <Form.Label>Date</Form.Label>
                            <Form.Control type="date" name="date" value={customerOrderDate.date} onChange={onChangeInput} />
                        </Form.Group>
                        <FormControl className="customer-report-status-select" size="small">
                            <InputLabel id="customer-order-status-label">Status</InputLabel>
                            <Select
                                labelId="customer-order-status-label"
                                id="customer-order-status"
                                value={status}
                                label="Status"
                                name="status"
                                onChange={onChangeInput}
                                disabled
                            >
                                <MenuItem value={0}>All Status</MenuItem>
                                <MenuItem disabled value=""><em>Payment Status</em></MenuItem>
                                <MenuItem value="1">COMPLETED</MenuItem>
                                <MenuItem value="2">PENDING</MenuItem>
                                <MenuItem value="3">CANCELLED</MenuItem>
                                <MenuItem disabled value=""><em>Rider Status</em></MenuItem>
                                <MenuItem value="5">DONE</MenuItem>
                                <MenuItem value="4">WAITING</MenuItem>
                            </Select>
                        </FormControl>
                    </>}
                    <Button variant="light" onClick={saveOrderTransaction} disabled={isAddDisabled}>
                        Find
                    </Button>
                </Form>
            </section>

            {submitLoadingAdd &&
                <div className="customer-report-progress">
                    <LinearProgress color="warning" />
                </div>
            }

            <section className="customer-report-kpis">
                <article className="customer-report-kpi">
                    <span>Transactions</span>
                    <strong>{shopOrderTransaction.total_count || 0}</strong>
                </article>
                {showFinancialAmounts && (
                    <article className="customer-report-kpi customer-report-kpi-received">
                        <span>Total Received</span>
                        <strong>{money(totalReceived)}</strong>
                        <small>{totalReceivedCount} payment{totalReceivedCount === 1 ? "" : "s"} received on this day</small>
                    </article>
                )}
                <article className="customer-report-kpi customer-report-photo-card">
                    <img src="/mapi_blossom.jpg" alt="Mapi Blossom" />
                </article>
                {showFinancialAmounts && role == 2 && (
                    <article className="customer-report-kpi customer-report-kpi-profit">
                        <span>Total Profit</span>
                        <strong>{money(shopOrderTransaction.total_profit)}</strong>
                    </article>
                )}
            </section>

            {showFinancialAmounts && <section className="customer-report-summary-grid">
                <article className="customer-report-panel customer-report-payment-panel">
                    <div className="customer-report-panel-header">
                        <div>
                            <p className="customer-report-eyebrow">Collection</p>
                            <h2>Payment Breakdown</h2>
                        </div>
                    </div>

                    <div className="customer-report-payment-list">
                        {accountingPaymentsLoading && <p className="customer-report-muted">Loading Central Accounting payments…</p>}
                        {accountingPaymentsError && <p className="customer-report-muted" role="alert">{accountingPaymentsError}</p>}
                        {!accountingPaymentsLoading && !accountingPaymentsError &&
                            legacyPaymentBreakdown.length === 0 && centralPaymentBreakdown.length === 0 &&
                            <p className="customer-report-muted">No payment method data available.</p>}
                        {legacyPaymentBreakdown.map((payment) => (
                            <div className="customer-report-payment-row" key={payment.payment_type_po_id || payment.id}>
                                <div>
                                    <strong>{formatPaymentLabel(payment)}</strong>
                                </div>
                                <div className="customer-report-payment-actions">
                                    <Link to={`../shopOrderTransaction/paymentTypeSales/${payment.payment_type_po_id || payment.id}+${customerOrderDate.date}`}>
                                        <PageviewIcon color="primary" />
                                    </Link>
                                    {payment.total_paid_count != payment.total_count ? (
                                        <Tooltip title={`Need to double-check all transactions in ${formatPaymentLabel(payment)}`}>
                                            <span><CloseIcon className="customer-report-icon-danger" /></span>
                                        </Tooltip>
                                    ) : (
                                        <CheckIcon className="customer-report-icon-success" />
                                    )}
                                    <strong>{money(payment.total_amount)}</strong>
                                </div>
                            </div>
                        ))}
                        {centralPaymentBreakdown.map(({ key, line, totalAmount, totalCount, confirmedCount }) => {
                            const label = centralCustomerPaymentLabel(line) || "Accounting payment";
                            return <div className="customer-report-payment-row" key={`central-${key}`}>
                                <div><strong>{label}</strong></div>
                                <div className="customer-report-payment-actions">
                                    <Link to={`/shopOrderTransaction/paymentTypeSales/central-${line.financial_account_id || line.financial_account?.id}+${selectedReportDate}`} aria-label={`View ${label} reconciliation`}>
                                        <PageviewIcon color="primary" />
                                    </Link>
                                    {confirmedCount < totalCount ? (
                                        <Tooltip title={`Some payments in ${label} are unconfirmed`}>
                                            <span><CloseIcon className="customer-report-icon-danger" /></span>
                                        </Tooltip>
                                    ) : <CheckIcon className="customer-report-icon-success" />}
                                    <strong>{money(totalAmount)}</strong>
                                </div>
                            </div>;
                        })}
                    </div>

                    <div className="customer-report-timing-heading">
                        <strong>Payment Timing</strong>
                        <span>How received payments relate to order dates</span>
                    </div>

                    <div className="customer-report-mini-grid">
                        <div className="customer-report-mini-card-inside">
                            <span>Same-Day Orders</span>
                            <strong>{money(paidInsidePeriod)}</strong>
                            <small>{paidInsidePeriodCount} payment{paidInsidePeriodCount === 1 ? "" : "s"} · order and payment dates match</small>
                        </div>
                        <Link
                            className="customer-report-mini-card-link customer-report-mini-card-outside"
                            to={`/shopOrderTransaction/paidOutsideDate/${customerOrderDate.date}`}
                            aria-label={`View ${paidOutsidePeriodCount} other-date transactions`}
                        >
                            <span>Other-Date Orders</span>
                            <strong>{money(paidOutsidePeriod)}</strong>
                            <small>{paidOutsidePeriodCount} payment{paidOutsidePeriodCount === 1 ? "" : "s"} · older or future orders paid on this day</small>
                            <em>View transactions →</em>
                        </Link>
                    </div>
                    <p className="customer-report-payment-equation">
                        Total Received = Same-Day Orders + Other-Date Orders paid on the selected day
                    </p>

                    {totalPostPaid > 0 && <div className="customer-report-post-paid">
                        <div>
                            <span>Collected Later · Post Paid</span>
                            <small>
                                Orders dated {moment(customerOrderDate.date).format("MMM D, YYYY")} that were paid after that date
                            </small>
                        </div>
                        <div className="customer-report-post-paid-total">
                            <strong>{money(totalPostPaid)}</strong>
                            <span>Not included in Total Received</span>
                        </div>
                    </div>}

                </article>

                <article className="customer-report-panel">
                    <div className="customer-report-panel-header">
                        <div>
                            <p className="customer-report-eyebrow">Report</p>
                            <h2>Costs and Adjustments</h2>
                        </div>
                        <Button variant="success" onClick={sendReport} disabled={isAddDisabled}>
                            Send Report
                        </Button>
                    </div>

                    {submitLoadingReport &&
                        <div className="customer-report-progress">
                            <LinearProgress />
                        </div>
                    }

                    <div className="customer-report-stat-list">
                        {role == 2 && <div><span>Total Profit</span><strong>{money(shopOrderTransaction.total_profit)}</strong></div>}
                        <div>
                            <span>Expenses</span>
                            <strong>{money(expenses.total_expenses)}</strong>
                            <Link to={"../reports/reportExpensesView/" + customerOrderDate.date}><PageviewIcon color="primary" /></Link>
                        </div>
                        {expenseV2.total_expense != 0 && expenseV2.total_expense != null &&
                            <div>
                                <span>Expenses V2</span>
                                <strong>{money(expenseV2.total_expense)}</strong>
                                <Link to={"../expensesV2/viewExpenseTransactionDate/" + customerOrderDate.date}><PageviewIcon color="primary" /></Link>
                            </div>
                        }
                        <div>
                            <span>Discount Loss</span>
                            <strong>{money(discountLoss.total_amount)}</strong>
                            <Link to={"../shopOrderTransaction/viewDiscountLoss/" + customerOrderDate.date}><PageviewIcon color="primary" /></Link>
                        </div>
                        <div>
                            <span>Discount</span>
                            <strong>{money(discount.total_amount)}</strong>
                            <Link to={"../shopOrderTransaction/viewDiscount/" + customerOrderDate.date}><PageviewIcon color="primary" /></Link>
                        </div>
                        <div>
                            <span>Spoilage</span>
                            <strong>{money(spoilage.total_cost)}</strong>
                            <Link to={"../reports/viewSpoilageReport/" + customerOrderDate.date}><PageviewIcon color="primary" /></Link>
                        </div>
                        {role == 2 && <div className="customer-report-net"><span>Net Profit</span><strong>{money(netProfit)}</strong></div>}
                    </div>
                </article>
            </section>}

            {!searchByTransactionId && <div className="customer-report-customer-grid">
                <section className="customer-report-table-card customer-report-new-customers">
                    <div className="customer-report-table-header">
                        <div>
                            <p className="customer-report-eyebrow">Customer growth</p>
                            <h2>New Customers</h2>
                        </div>
                        <span>{newCustomers.length} records · {money(newCustomerTotalSales)} total</span>
                    </div>

                    <div className="customer-report-table-wrap customer-report-new-customers-wrap">
                        <table className="customer-report-table customer-report-table-simple customer-report-table-compact">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Customer Type</th>
                                    <th>Customer Created</th>
                                    <th>Total Sales</th>
                                </tr>
                            </thead>
                            <tbody>
                                {newCustomers.length === 0 ? (
                                    <tr>
                                        <td className="customer-report-empty" colSpan="4">
                                            No new customers for this date
                                        </td>
                                    </tr>
                                ) : newCustomers.map((customer) => (
                                    <tr key={customer.customer_id || customer.requestor_id || `${customer.requestor_name}-${customer.store_name}`}>
                                        <td>
                                            <strong>{customer.requestor_name || "-"}</strong>
                                            {customer.store_name && <span>{customer.store_name}</span>}
                                        </td>
                                        <td>{customer.customer_type || "-"}</td>
                                        <td>{moment(customer.customer_created_date).format("MMMM D, YYYY")}</td>
                                        <td className="customer-report-amount">{money(customer.totalSales)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="customer-report-table-card customer-report-top-customers">
                    <div className="customer-report-table-header">
                        <div>
                            <p className="customer-report-eyebrow">Daily leaders</p>
                            <h2>Top Sales Customers</h2>
                        </div>
                        <span>Top 5</span>
                    </div>

                    <div className="customer-report-table-wrap">
                        <table className="customer-report-table customer-report-table-simple customer-report-table-compact">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>Customer</th>
                                    <th>Total Sales</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topSalesCustomers.length === 0 ? (
                                    <tr>
                                        <td className="customer-report-empty" colSpan="3">
                                            No completed sales for this date
                                        </td>
                                    </tr>
                                ) : topSalesCustomers.map((customer, index) => (
                                    <tr key={getCustomerKey(customer)}>
                                        <td className="customer-report-rank">#{index + 1}</td>
                                        <td>
                                            <strong>{customer.requestor_name || "-"}</strong>
                                            {customer.store_name && <span>{customer.store_name}</span>}
                                        </td>
                                        <td className="customer-report-amount">{money(customer.totalSales)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>}

            <section className="customer-report-table-card">
                <div className="customer-report-table-header">
                    <div>
                        <p className="customer-report-eyebrow">Details</p>
                        <h2>Online Orders</h2>
                    </div>
                    <div className="customer-report-table-tools">
                        {!searchByTransactionId && <Form.Control
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search orders..."
                            aria-label="Search online orders"
                        />}
                        <span>{visibleTransactions.length} records</span>
                    </div>
                </div>

                <div className="customer-report-table-wrap">
                    <table className="customer-report-table customer-report-online-orders-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Shop</th>
                                <th>Customer</th>
                                <th>Qty</th>
                                <th>Account</th>
                                <th>Total</th>
                                {role == 2 && <th>Profit</th>}
                                <th>Date</th>
                                <th>Payment</th>
                                <th className="customer-report-pickup-col">Pick Up</th>
                                <th className="customer-report-delivery-col">Delivery</th>
                                <th className="customer-report-actions-col">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleTransactions.length === 0 ? (
                                <tr>
                                    <td className="customer-report-empty" colSpan={role == 2 ? 13 : 12}>No Data Available</td>
                                </tr>
                            ) : visibleTransactions.map((transaction) => {
                                const primaryVipCustomer = getPrimaryTransactionVipCustomer(transaction);
                                const vipCustomers = getTransactionVipCustomers(transaction);
                                const transactionIsNewCustomer = isNewCustomer(transaction);
                                const transactionTags = getTransactionCategoryTags(transaction);
                                const legacyPayments = Array.isArray(transaction.mode_of_payment) ? transaction.mode_of_payment : [];
                                const accountingSummary = centralSummaryFor(transaction);
                                const centralPaymentLines = hasLegacyPayments(transaction) ? [] : centralPaymentLinesFor(transaction);
                                const centralRefunds = centralRefundsFor(transaction);
                                const totalRefunded = centralRefunds.reduce(
                                    (total, refund) => total + Number(refund.amount || 0),
                                    0
                                );
                                const refundTooltip = centralRefunds.map((refund) => [
                                    refund.refund_date ? moment(refund.refund_date).format("MMM D, YYYY") : null,
                                    ...centralRefundDetailParts(refund),
                                ].filter(Boolean).join(" · ")).join(" | ");
                                const paymentStatus = displayedPaymentStatus(transaction);
                                const overpayment = overpaymentFor(transaction);
                                const deliveryFee = deliveryFeeFor(transaction);
                                const grossTotalReceived = Number(
                                    accountingSummary?.total_received
                                    ?? overpayment?.gross_total_account
                                    ?? deliveryFee?.total_account
                                    ?? legacyPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0)
                                ) || 0;
                                const displayedPaymentCount = legacyPayments.length > 0
                                    ? legacyPayments.length
                                    : centralPaymentLines.length;

                                return (
                                    <tr
                                        key={transaction.id}
                                        className={[
                                            transactionIsNewCustomer ? "customer-report-new-customer-row" : "",
                                            overpayment ? "customer-report-overpayment-row" : "",
                                            deliveryFee ? "customer-report-delivery-fee-row" : ""
                                        ].filter(Boolean).join(" ")}
                                    >
                                        <td className="customer-report-id customer-report-id-cell">
                                            {primaryVipCustomer &&
                                                <span
                                                    className="customer-report-vip-stripe"
                                                    style={{ backgroundColor: primaryVipCustomer.vip_color || '#6c757d' }}
                                                ></span>
                                            }
                                            <span className="customer-report-id-stack">
                                                <span className="customer-report-order-id">#{transaction.id}</span>
                                                {transaction.delivery_customer_id != 0 &&
                                                    <span className="customer-report-delivery-order-badge">Delivery Order</span>
                                                }
                                                {overpayment &&
                                                    <Tooltip title={`Total account ${money(overpayment.total_account)} exceeds the order total ${money(overpayment.total_amount)}. Refund ${money(overpayment.refund_amount)}.`}>
                                                        <span className="customer-report-overpayment-badge">
                                                            Refund needed: {money(overpayment.refund_amount)}
                                                        </span>
                                                    </Tooltip>
                                                }
                                                {totalRefunded > 0 &&
                                                    <Tooltip title={refundTooltip}>
                                                        <span className="customer-report-refunded-badge">
                                                            Refunded: {money(totalRefunded)}
                                                        </span>
                                                    </Tooltip>
                                                }
                                                {deliveryFee &&
                                                    <Tooltip title={`${deliveryFee.provider} delivery fee collected from the customer. This ${money(deliveryFee.amount)} is held in Accounting Payables and is not a customer refund.`}>
                                                        <span className="customer-report-delivery-fee-badge">
                                                            {deliveryFee.provider} payable: {money(deliveryFee.amount)}
                                                        </span>
                                                    </Tooltip>
                                                }
                                                {vipCustomers.length > 0 &&
                                                    <span className="customer-report-vip-badge-list">
                                                        {vipCustomers.map((vipCustomer, index) => (
                                                            <Tooltip
                                                                key={vipCustomer.vip_customer_transaction_id || vipCustomer.vip_customer_id || `${transaction.id}-${index}`}
                                                                title={"VIP Customer: " + getTransactionVipCustomerNames(transaction)}
                                                            >
                                                                <span
                                                                    className="customer-report-vip-badge"
                                                                    style={{ backgroundColor: vipCustomer.vip_color || '#6c757d' }}
                                                                >
                                                                    {vipCustomer.vip_name}
                                                                </span>
                                                            </Tooltip>
                                                        ))}
                                                    </span>
                                                }
                                            </span>
                                        </td>
                                        <td>
                                            <strong>{transaction.shop_name}</strong>
                                            <span>{transaction.customer_type}</span>
                                            {transactionTags.length > 0 &&
                                                <span className="customer-report-tag-list" title="Transaction category tags">
                                                    {transactionTags.map((tag) => (
                                                        <span className="customer-report-tag" key={`${transaction.id}-${tag}`}>{tag}</span>
                                                    ))}
                                                </span>
                                            }
                                        </td>
                                        <td>
                                            <strong>{transaction.requestor_name}</strong>
                                            {transaction.store_name && <span>{transaction.store_name.toUpperCase()}</span>}
                                            {transactionIsNewCustomer &&
                                                <Tooltip title={`Customer created ${moment(transaction.customer_created_date).format("MMMM D, YYYY")}`}>
                                                    <span className="customer-report-new-customer-badge">New Customer</span>
                                                </Tooltip>
                                            }
                                        </td>
                                        <td>{transaction.shop_order_transaction_total_quantity != 0 ? transaction.shop_order_transaction_total_quantity : "-"}</td>
                                        <td>
                                            <div className="customer-report-bank-list">
                                                {legacyPayments.map((sot, index) => (
                                                    <div className="customer-report-payment-account" key={`${transaction.id}-${sot.id || index}-${index}`}>
                                                        <strong>{money(sot.amount)}</strong>
                                                        {getPaymentLabelParts(sot).map((detail, detailIndex) => (
                                                            <small key={`${detail}-${detailIndex}`}>{detail}</small>
                                                        ))}
                                                    </div>
                                                ))}
                                                {centralPaymentLines.map((line, index) => (
                                                    <div className="customer-report-payment-account" key={`${transaction.id}-accounting-${line.id || line.paymentId}-${index}`}>
                                                        <strong>{money(line.amount)}</strong>
                                                        {centralPaymentLabelParts(line).map((detail, detailIndex) => (
                                                            <small key={`${detail}-${detailIndex}`}>{detail}</small>
                                                        ))}
                                                    </div>
                                                ))}
                                                {displayedPaymentCount > 1 && grossTotalReceived > 0 &&
                                                    <div className="customer-report-received-total">
                                                        <small>Total received</small>
                                                        <strong>{money(grossTotalReceived)}</strong>
                                                    </div>
                                                }
                                            </div>
                                        </td>
                                        <td className="customer-report-amount">{transaction.shop_order_transaction_total_price != 0 ? money(transaction.shop_order_transaction_total_price) : "-"}</td>
                                        {role == 2 && <td className="customer-report-amount">{transaction.profit != 0 ? money(transaction.profit) : "-"}</td>}
                                        <td>
                                            <div className="customer-report-date-cell">
                                                <span className={transaction.date != transaction.created_at ? "customer-report-date-changed" : ""}>{transaction.date}</span>
                                                {transaction.status == 2 && transaction.is_pickup == 0 &&
                                                    <IconButton size="small">
                                                        <UpdateIcon color="primary" onClick={(e) => handleOpen(transaction.id, e)} />
                                                    </IconButton>
                                                }
                                            </div>
                                        </td>
                                        <td><span className={paymentStatus.className}>{paymentStatus.label}</span></td>
                                        <td className="customer-report-pickup-col">
                                            <div className="customer-report-status-action customer-report-pickup-action">
                                                <span className={pickupStatusClass(transaction.is_pickup)}>{transaction.is_pickup === 1 ? "Done" : "Waiting"}</span>
                                                <IconButton size="small">
                                                    <UpdateIcon color="primary" onClick={(e) => handleOpenPickUp(transaction.id, e)} />
                                                </IconButton>
                                            </div>
                                        </td>
                                        <td className="customer-report-delivery-col">
                                            <div className="customer-report-status-action customer-report-delivery-action">
                                                {transaction.delivery_customer_id != 0 && transaction.delivery_status == 1 &&
                                                    <span className="status-pill status-success">Delivered</span>
                                                }
                                                {transaction.delivery_customer_id != 0 && transaction.delivery_status == 0 &&
                                                    <Tooltip title="Delete">
                                                        <span className="customer-report-delivery-pending">
                                                            <span className="status-pill status-warning">Pending Delivery</span>
                                                            <IconButton size="small">
                                                                <DeleteIcon color="error" onClick={(e) => openDelete(transaction.id, e)} />
                                                            </IconButton>
                                                        </span>
                                                    </Tooltip>
                                                }
                                                {transaction.delivery_customer_id == 0 && <span className="customer-report-muted">None</span>}
                                                <IconButton size="small">
                                                    <UpdateIcon color="primary" onClick={(e) => handleOpenDelivery(transaction.id, e)} />
                                                </IconButton>
                                            </div>
                                        </td>
                                        <td className="customer-report-actions-col">
                                            <div className="customer-report-actions customer-report-actions-compact">
                                                <Tooltip title="View transaction">
                                                    <IconButton component={Link} to={"../shopOrderTransaction/completedShopOrderTransaction/" + transaction.id} size="small">
                                                        <VisibilityOutlinedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {transaction.shop_order_transaction_total_quantity != 0 && (
                                                    <Tooltip title={Number(transaction.print_count) > 0 ? `Print receipt (${transaction.print_count} recorded)` : "Print receipt"}>
                                                        <IconButton component={Link} to={"../shopOrderTransaction/receiptOrder/" + transaction.id} size="small">
                                                            <Badge badgeContent={Number(transaction.print_count)} invisible={!(Number(transaction.print_count) > 0)} max={999}
                                                                sx={{ '& .MuiBadge-badge': { bgcolor: '#a95317', color: '#fff' } }}>
                                                                <PrintOutlinedIcon fontSize="small" />
                                                            </Badge>
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                {transaction.delivery_customer_id != 0 && (
                                                    Number(transaction.is_pickup) === 1 ? (
                                                        <Tooltip title="Delivery receipt">
                                                            <IconButton component={Link} to={"../shopOrderTransaction/deliveryReceipt/" + transaction.id} size="small">
                                                                <LocalShippingOutlinedIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    ) : (
                                                        <Tooltip title="Complete pick-up to enable">
                                                            <span><IconButton size="small" disabled><LocalShippingOutlinedIcon fontSize="small" /></IconButton></span>
                                                        </Tooltip>
                                                    )
                                                )}
                                                <Tooltip title="Update transaction">
                                                    <IconButton component={Link} to={"../shopOrderTransaction/addProductShopOrderTransaction/" + transaction.id} size="small" className="customer-report-update-action">
                                                        <EditOutlinedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {transaction.status != 3 &&
                                                    <Tooltip title={transaction.shop_order_transaction_total_price != 0 ? "Cancel all products before cancelling this order" : "Cancel order"}>
                                                        <span>
                                                            <IconButton
                                                                size="small"
                                                                onClick={(e) => deleteShopOrderTransaction(transaction)}
                                                                disabled={transaction.shop_order_transaction_total_price != 0 ? true : false}
                                                                className="customer-report-delete-action"
                                                            >
                                                                <CancelOutlinedIcon fontSize="small" />
                                                            </IconButton>
                                                        </span>
                                                    </Tooltip>
                                                }
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <Dialog
                open={submitOpenModal}
                onClose={handleSubmitCloseModal}
                aria-labelledby="alert-dialog-title"
                aria-describedby="alert-dialog-description"
            >

                <DialogTitle id="alert-dialog-title">
                    {"Cancel this customer order?"}
                </DialogTitle>
                {submitLoading &&
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress />
                    </div>
                }
                <DialogActions>
                    <Button onClick={handleSubmitCloseModal}>Cancel</Button>
                    <Button color="error" variant="contained" onClick={updateShopOrderTransactionStatus} autoFocus>
                        Cancel order
                    </Button>
                </DialogActions>
            </Dialog>

            <Modal
                keepMounted
                open={open}
                onClose={handleClose}
                aria-labelledby="keep-mounted-modal-title"
                aria-describedby="keep-mounted-modal-description"
            >
                <Box sx={style}>
                    <Typography id="keep-mounted-modal-title" variant="h6" component="h2">
                        Update Date
                    </Typography>

                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label></Form.Label>
                        <Form.Control type="date" value={shopOrderTransactionUpdateModal.date} name="date" onChange={onChangeDate} />
                    </Form.Group>


                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Button variant="primary" onClick={updateDate}>
                            Submit
                        </Button>
                    </Box>
                </Box>
            </Modal>

            <Modal
                keepMounted
                open={openDelivery}
                onClose={hanldeCloseDelivery}
                aria-labelledby="keep-mounted-modal-title"
                aria-describedby="keep-mounted-modal-description"
            >
                <Box sx={style}>
                    <Typography id="keep-mounted-modal-title" variant="h4" align="center" component="h2">
                        For Delivery
                    </Typography>
                    <br></br>
                    {formDeliveryErrors.name && <p style={{ color: "red" }}>{formDeliveryErrors.name}</p>}
                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label>Receiver Name</Form.Label>
                        <Form.Control type="text" value={deliveryModal.name} name="name" onChange={onChangeDelivery} />
                    </Form.Group>
                    {formDeliveryErrors.address && <p style={{ color: "red" }}>{formDeliveryErrors.address}</p>}
                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label>Address</Form.Label>
                        <Form.Control type="text" value={deliveryModal.address} name="address" onChange={onChangeDelivery} />
                    </Form.Group>
                    {formDeliveryErrors.contact_number && <p style={{ color: "red" }}>{formDeliveryErrors.contact_number}</p>}
                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label>Contact Number</Form.Label>
                        <Form.Control type="text" value={deliveryModal.contact_number} name="contact_number" onChange={onChangeDelivery} />
                    </Form.Group>
                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label>Note</Form.Label>
                        <Form.Control type="text" value={deliveryModal.note} name="note" onChange={onChangeDelivery} />
                    </Form.Group>
                    {formDeliveryErrors.note && <p style={{ color: "red" }}>{formDeliveryErrors.note}</p>}
                    {formDeliveryErrors.date && <p style={{ color: "red" }}>{formDeliveryErrors.date}</p>}
                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label>Date</Form.Label>
                        <Form.Control type="date" value={deliveryModal.date} name="date" onChange={onChangeDelivery} />
                    </Form.Group>
                    {formDeliveryErrors.driver_id && <p style={{ color: "red" }}>{formDeliveryErrors.driver_id}</p>}
                    <FormControl required={Number(deliveryModal.status) === 1} sx={{ width: '100%', mb: 2 }}>
                        <InputLabel>Driver</InputLabel>
                        <Select name="driver_id" label="Driver" value={deliveryModal.driver_id || ''} onChange={onChangeDelivery}>
                            {requestorList.map((user) => <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>)}
                        </Select>
                    </FormControl>
                    {formDeliveryErrors.helper_id && <p style={{ color: "red" }}>{formDeliveryErrors.helper_id}</p>}
                    <FormControl required={Number(deliveryModal.status) === 1} sx={{ width: '100%', mb: 2 }}>
                        <InputLabel>Helper</InputLabel>
                        <Select name="helper_id" label="Helper" value={deliveryModal.helper_id || ''} onChange={onChangeDelivery}>
                            {requestorList.map((user) => <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>)}
                        </Select>
                    </FormControl>

                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>is Delivered ? </Form.Label>
                        <Checkbox
                            checked={deliveryModal.status === 0 ? false : true}
                            onChange={onChangeDeliveryStatus}
                            inputProps={{ 'aria-label': 'controlled' }}
                        />
                    </Form.Group>
                    <br></br>
                    <br></br>
                    {submitDeliveryLoadingDisabled &&
                        <LinearProgress color="warning" />
                    }
                    <br></br>
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Button variant="primary"
                            onClick={updateDelivery}
                            disabled={isDeliveryDisabled}
                        >
                            Submit
                        </Button>


                    </Box>
                </Box>
            </Modal>

            <Modal
                keepMounted
                open={openRider}
                onClose={handleCloseRider}
                aria-labelledby="keep-mounted-modal-title"
                aria-describedby="keep-mounted-modal-description"
            >
                <Box sx={style}>
                    <Typography id="keep-mounted-modal-title" variant="h6" component="h2">
                        Add Rider Name
                    </Typography>

                    <Form.Group className="w-45 mb-3" controlId="formBasicEmail">
                        <Form.Label></Form.Label>
                        <Form.Control type="text" value={shopOrderTransactionUpdateModal.rider_name} name="rider_name" onChange={onChangeDate} />
                    </Form.Group>


                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Button variant="primary" onClick={updateDate}>
                            Submit
                        </Button>
                    </Box>
                </Box>
            </Modal>

            <Modal
                keepMounted
                open={openPickUp}
                onClose={handleClosePickUp}
                aria-labelledby="keep-mounted-modal-title"
                aria-describedby="keep-mounted-modal-description"
            >
                <Box sx={style}>
                    <Typography id="keep-mounted-modal-title" variant="h6" component="h2">
                        Pick Up Status
                    </Typography>

                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>Is Pick-up ?</Form.Label>

                        <Tooltip
                            title={
                                disabledPickUp
                                    ? "Please fill up all 3 required fields (Checker, Dispatcher, Preparer)"
                                    : ""
                            }
                        >
                            <span>
                                <Checkbox
                                    checked={pickUpModal.is_pickup !== 0}
                                    onChange={onChangePaymentTypeStatus}
                                    inputProps={{ 'aria-label': 'controlled' }}
                                    disabled={disabledPickUp}
                                />
                            </span>
                        </Tooltip>
                    </Form.Group>

                    <FormControl sx={{ minWidth: 200 }}>
                        <InputLabel>Preparer </InputLabel>
                        <Select name="preparer_id" onChange={onChange} value={pickUpModal.preparer_id}>
                            {requestorList.map((requestor) => (
                                <MenuItem key={requestor.id} value={requestor.id}>
                                    {requestor.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <br></br>
                    <br></br>
                    <FormControl sx={{ minWidth: 200 }}>
                        <InputLabel>Checker </InputLabel>
                        <Select name="checker_id" onChange={onChange} value={pickUpModal.checker_id}>
                            {requestorList.map((requestor) => (
                                <MenuItem key={requestor.id} value={requestor.id}>
                                    {requestor.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <br></br>
                    <br></br>

                    <FormControl sx={{ minWidth: 200 }}>
                        <InputLabel>Dispatcher</InputLabel>
                        <Select name="dispatcher_id" onChange={onChange} value={pickUpModal.dispatcher_id} >
                            {requestorList.map((requestor) => (
                                <MenuItem key={requestor.id} value={requestor.id}>
                                    {requestor.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <br></br>
                    <br></br>

                    <Typography id="keep-mounted-modal-title" variant="h6" component="h2">
                        Customer Details
                    </Typography>
                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>First Name</Form.Label>
                        <Form.Control type="text" value={pickUpModal.first_name} name="first_name" placeholder="Enter First Name" disabled />
                    </Form.Group>

                    {formErrorsPickUp.last_name && <p style={{ color: "red" }}>{formErrorsPickUp.last_name}</p>}
                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>Last Name*</Form.Label>
                        <Form.Control type="text" value={pickUpModal.last_name} name="last_name" placeholder="Enter Last Name" onChange={onChangeCustomer} />
                    </Form.Group>
                    {formErrorsPickUp.contact_number && <p style={{ color: "red" }}>{formErrorsPickUp.contact_number}</p>}
                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>Contact Number*</Form.Label>
                        <Form.Control type="text" value={pickUpModal.contact_number} name="contact_number" placeholder="Enter Contact Number" onChange={onChangeCustomer} />
                    </Form.Group>
                    {formErrorsPickUp.address && <p style={{ color: "red" }}>{formErrorsPickUp.address}</p>}
                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>Address*</Form.Label>
                        <Form.Control type="text" value={pickUpModal.address} name="address" placeholder="Enter Address" onChange={onChangeCustomer} />
                    </Form.Group>
                    {formErrorsPickUp.store_name && <p style={{ color: "red" }}>{formErrorsPickUp.store_name}</p>}
                    <Form.Group className="mb-3" controlId="formBasicEmail">
                        <Form.Label>Store Name*</Form.Label>
                        <Form.Control type="text" value={pickUpModal.store_name} name="store_name" placeholder="Enter Store Name" onChange={onChangeCustomer} />
                    </Form.Group>


                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Button variant="primary" onClick={updatePickUp}>
                            Submit
                        </Button>
                    </Box>
                </Box>
            </Modal>

            <Dialog
                open={deleteOpenModal}
                onClose={handleDeleteCloseModal}
                aria-labelledby="alert-dialog-title"
                aria-describedby="alert-dialog-description"
            >

                <DialogTitle id="alert-dialog-title">
                    {"Are you sure you want to Delete?"}
                </DialogTitle>
                {submitLoading &&
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress />
                    </div>
                }
                <DialogActions>
                    <Button onClick={handleDeleteCloseModal}>Cancel</Button>
                    <Button onClick={(e) => deleteOrderTransaction(deleteId, e)} autoFocus>
                        Agree
                    </Button>
                </DialogActions>
            </Dialog>
        </div >
    )
}

export default CustomerOrderTransactionList
