import React, { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header/Header';
import Navbar from '../components/Navbar/Navbar';
import Footer from '../components/Footer/Footer';
import CartDrawer from '../components/CartDrawer/CartDrawer';
import LoginModal from '../components/LoginModal/LoginModal';
import { useUI } from '../context/UIContext';

const HIDE_CART_ROUTES = ['/checkout', '/order-confirmation'];

function isHideCartRoute(pathname) {
  return HIDE_CART_ROUTES.some((route) => pathname.startsWith(route));
}

function MainLayout() {
  const { pathname } = useLocation();
  const { closeCart } = useUI();
  const showCartDrawer = !isHideCartRoute(pathname);

  useLayoutEffect(() => {
    if (!showCartDrawer) {
      closeCart();
    }
  }, [showCartDrawer, closeCart]);

  return (
    <div className="flex flex-col min-h-screen bg-brand-bg">
      <div className="sticky top-0 z-[999] w-full shadow-md">
        <Header />
        <Navbar />
      </div>

      <main className="flex-grow w-full">
        <Outlet />
      </main>

      <Footer />

      {showCartDrawer && <CartDrawer />}
      <LoginModal />
    </div>
  );
}

export default MainLayout;
