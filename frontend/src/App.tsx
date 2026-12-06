import { Route, Routes } from "react-router-dom";

// Admin Components
import AdminFrame from "./components/AdminFrame";
import CreateUpdateProduct from "./components/pages/admin-create-update-product/CreateUpdateProduct";
import ProductsTable from "./components/pages/admin-create-update-product/ProductsPage";
import ShippingPage from "./components/pages/admin-create-update-product/ShippingPage";

import CategoryManagerPage from './components/pages/admin-create-update-product/Category';
import OrdersPage from './components/pages/admin-create-update-product/orders';
import OrderDetailPage from './components/pages/admin-create-update-product/OrderDetail';
import PaymentComponent from "./components/pages/admin-create-update-product/Payment";
import MediaManager from "./components/MediaManager";

// User Components
import NavBar from "./components/NavBar";
import ShopPage from "./components/pages/shop-page/ShopPage";
import CartPage from "./components/pages/cart-page/CartPage";
import CheckoutPage from "./components/pages/checkout-page/CheckoutPage";
import AuthPage from './components/pages/auth-page/AuthPage';
import LandingPage from "./components/pages/landing-page/LandingPage";
import ProductPage from "./components/pages/product-page/ProductPage";
import MyProductPageFinal from "./components/pages/product-page/MyProductPage";
import ThankYouPage from "./components/pages/thank-you/ThankYouPage";

// User Profile Components
import UserLayout from "./components/pages/user/UserLayout";
import UserProfile from "./components/pages/user/UserProfile";
import UserOrders from "./components/pages/user/UserOrders";
import UserWishlist from "./components/pages/user/UserWishlist";

// Utility Components
import NotFound from "./components/NotFound";
import UnderDevelopment from "./components/UnderDevelopment";
import { JSX } from "react";
import MyOrdersPage from "./components/pages/user/MyOrdersPage";
import MyOrderDetailPage from "./components/pages/user/OrderDetailPage";
import { DashboardPage } from "./components/pages/admin-create-update-product/dashboard/DashboardPage";
import UsersPage from "./components/pages/admin-create-update-product/users/Users";
import UserDetailPage from "./components/pages/admin-create-update-product/users/UserDetail";


// Route configuration types
interface AdminRoute {
  path: string;
  element: JSX.Element;
  exact?: boolean;
}

interface UserRoute {
  path: string;
  element: JSX.Element;
  exact?: boolean;
}

function App() {
  // Admin routes configuration
  const adminRoutes: AdminRoute[] = [
    { path: "/admin/create", element: <CreateUpdateProduct /> },
    { path: "/admin", element: <DashboardPage /> },
    { path: "/admin/orders", element: <OrdersPage /> },
    { path: "/admin/orders/:id", element: <OrderDetailPage /> },
    { path: "/admin/update/:productId", element: <CreateUpdateProduct mode={2} /> },
    { path: "/admin/media", element: <MediaManager /> },
    { path: "/admin/paymentSettings", element: <PaymentComponent /> },
    { path: "/admin/categories", element: <CategoryManagerPage /> },
    { path: "/admin/products", element: <ProductsTable /> },
    { path: "/admin/shipping", element: <ShippingPage /> },
    { path: "/admin/dashboard", element: <DashboardPage /> },
    { path: "/admin/users", element: <UsersPage /> },
    { path: "/admin/users/:userId", element: <UserDetailPage /> },
  ];

  // Under development admin routes
  const underDevelopmentRoutes: string[] = [
    // "/admin/dashboard",
    "/admin/custom", 
    "/admin/clients",
    "/admin/statistics",
    "/admin/marketing",
    "/admin/members",
  ];

  // Public routes
  const publicRoutes: UserRoute[] = [
    { path: "/product1/:productId", element: <ProductPage /> },
    { path: "/product/:productId", element: <MyProductPageFinal /> },
    { path: "/shop", element: <ShopPage /> },
    { path: "/cart", element: <CartPage /> },
    { path: "/thank-you", element: <ThankYouPage /> },
    { path: "/checkout", element: <CheckoutPage /> },
    { path: "/auth", element: <AuthPage /> },
  ];

  // Wrapper component for admin routes
  const AdminWrapper = ({ children }: { children: React.ReactNode }) => (
    <AdminFrame>{children}</AdminFrame>
  );

  // Wrapper component for public routes with navbar
  const PublicWrapper = ({ children }: { children: React.ReactNode }) => (
    <>
      {/* <NavBar /> */}
      {children}
    </>
  );
  

  return (
    <div className="App">
      <Routes>
        {/* Home Route */}
        <Route 
          path="/" 
          element={
            <PublicWrapper>
              <LandingPage />
            </PublicWrapper>
          } 
        />

        {/* Admin Routes */}
        {adminRoutes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<AdminWrapper>{route.element}</AdminWrapper>}
          />
        ))}

        {/* Under Development Admin Routes */}
        {underDevelopmentRoutes.map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <AdminWrapper>
                <UnderDevelopment />
              </AdminWrapper>
            }
          />
        ))}

        {/* User Profile Routes */}
        <Route path="/user">
          <Route 
            path="profile" 
            element={
              <UserLayout>
                <UserProfile />
              </UserLayout>
            } 
          />
          <Route 
            path="orders" 
            element={
              <UserLayout>
                {/* <UserOrders /> */}
                <MyOrdersPage />
              </UserLayout>
            } 
          />
          <Route 
            path="my-orders/:id" 
            element={
              <UserLayout>
                {/* <UserOrders /> */}
                <MyOrderDetailPage />
              </UserLayout>
            } 
          />
          <Route 
            path="wishlist" 
            element={
              <UserLayout>
                <UserWishlist />
              </UserLayout>
            } 
          />
        </Route>

        {/* Public Routes */}
        {publicRoutes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<PublicWrapper>{route.element}</PublicWrapper>}
          />
        ))}

        {/* 404 Catch-all Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

export default App;