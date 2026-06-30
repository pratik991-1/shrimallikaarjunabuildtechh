import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from './constants/routes';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import SearchResults from './pages/SearchResults';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import { UIProvider } from './context/UIContext';
import { SearchProvider } from './context/SearchContext';
import { WishlistProvider } from './context/WishlistContext';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { ProductProvider } from './context/ProductContext';
import { CategoryProvider } from './context/CategoryContext';
import RazorpayPreloader from './components/RazorpayPreloader';

import UserRoutes from './routes/UserRoutes';
import AdminProtectedRoute from './routes/AdminProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';

const ProductPage = lazy(() => import('./pages/ProductPage').then((m) => ({ default: m.ProductPage })));
const Cart = lazy(() => import('./pages/Cart').then((m) => ({ default: m.Cart })));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ProductsManagement = lazy(() => import('./pages/admin/ProductsManagement'));
const CategoryManagement = lazy(() => import('./pages/admin/CategoryManagement'));
const OrdersManagement = lazy(() => import('./pages/admin/OrdersManagement'));
const UsersManagement = lazy(() => import('./pages/admin/UsersManagement'));
const Settings = lazy(() => import('./pages/admin/Settings'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[40vh] text-neutral-400 text-xs font-semibold uppercase tracking-wider">
      Loading...
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <RazorpayPreloader />
      <CategoryProvider>
        <ProductProvider>
          <UIProvider>
            <SearchProvider>
              <WishlistProvider>
                <CartProvider>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route element={<MainLayout />}>
                        <Route path={ROUTES.HOME} element={<Home />} />
                        <Route path={ROUTES.CATEGORY} element={<CategoryPage />} />
                        <Route path="/:category/:subcategory" element={<CategoryPage />} />
                        <Route path="/:category/:subcategory/:subsection" element={<CategoryPage />} />

                        <Route path="/face" element={<Navigate to="/category/face" replace />} />
                        <Route path="/foot" element={<Navigate to="/category/foot" replace />} />
                        <Route path="/eye" element={<Navigate to="/category/eye" replace />} />
                        <Route path="/hand" element={<Navigate to="/category/hand" replace />} />
                        <Route path="/head" element={<Navigate to="/category/head" replace />} />
                        <Route path="/hearing" element={<Navigate to="/category/hearing" replace />} />
                        <Route path="/fall-protection" element={<Navigate to="/category/fall-protection" replace />} />
                        <Route path="/respiratory" element={<Navigate to="/category/respiratory" replace />} />
                        <Route path="/workwear" element={<Navigate to="/category/workwear" replace />} />
                        <Route path="/gas-detector" element={<Navigate to="/category/gas-detector" replace />} />

                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />

                        <Route element={<UserRoutes />}>
                          <Route path="/profile" element={<ProfilePage />} />
                          <Route path="/orders" element={<OrdersPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
                          <Route path="/cart" element={<Cart />} />
                          <Route path="/wishlist" element={<Wishlist />} />
                        </Route>

                        <Route path="/search" element={<SearchResults />} />
                        <Route path={ROUTES.PRODUCT} element={<ProductPage />} />
                      </Route>

                      <Route path="/admin/login" element={<AdminLogin />} />

                      <Route
                        path="/admin"
                        element={
                          <AdminProtectedRoute>
                            <AdminLayout />
                          </AdminProtectedRoute>
                        }
                      >
                        <Route index element={<Navigate to="/admin/dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="products" element={<ProductsManagement />} />
                        <Route path="categories" element={<CategoryManagement />} />
                        <Route path="orders" element={<OrdersManagement />} />
                        <Route path="users" element={<UsersManagement />} />
                        <Route path="settings" element={<Settings />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </CartProvider>
              </WishlistProvider>
            </SearchProvider>
          </UIProvider>
        </ProductProvider>
      </CategoryProvider>
    </AuthProvider>
  );
}

export default App;
