import React from "react";
import { Link, useLocation } from "react-router-dom";
import useActiveShopColor from "../Shop/useActiveShopColor";
import branchIcon from "../Shop/branchIcon";
import appConfig from "../../config/appConfig";
import "./UserLoginNav.css";

const UserLoginNav = () => {
    const location = useLocation();
    const shopName = appConfig.branchDisplayName;
    const shopColor = useActiveShopColor();

    const isLoginPage = location.pathname === "/" || location.pathname === "/login" || location.pathname === "/staff-login";

    return (
        <header className="public-nav" style={{ "--shop-color": shopColor }}>
            <div className="public-nav-inner">
                <Link className="public-nav-brand" to="/login" aria-label={`${shopName} login`}>
                    <img className="public-nav-logo" src={branchIcon} alt="" />
                    <span className="public-nav-brand-copy">
                        <strong>{shopName}</strong>
                        <small>Operations Management System</small>
                    </span>
                </Link>

                <nav className="public-nav-actions" aria-label="Account navigation">
                    <Link
                        className={`public-nav-link${isLoginPage ? " active" : ""}`}
                        to="/login"
                        aria-current={isLoginPage ? "page" : undefined}
                    >
                        Sign in
                    </Link>
                </nav>
            </div>
        </header>
    );
};

export default UserLoginNav;
