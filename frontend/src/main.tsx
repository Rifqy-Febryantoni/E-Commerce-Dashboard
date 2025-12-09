import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import AddProductPage from './pages/AddProductPage.tsx';
import ProductDetailPage from './pages/ProductDetailPage.tsx';
import CartPage from './pages/CartPage.tsx';
import OrderHistoryPage from './pages/OrderHistoryPage.tsx';
import SellerDashboardPage from './pages/SellerDashboardPage.tsx';
import SellerOrdersPage from './pages/SellerOrdersPage.tsx';
import SellerInventoryPage from './pages/SellerInventoryPage.tsx';
import EditProductPage from './pages/EditProductPage.tsx';
import LoginPage from './pages/LoginPage.tsx';
import RegisterPage from './pages/RegisterPage.tsx';
import { HomePage } from './pages/HomePage.tsx'; 

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />, 
    children: [
      {
        index: true, 
        element: <HomePage />, // When user visits '/', HomePage is rendered as default
      },
      {
        path: 'login',
        element: <LoginPage />, // '/login' route renders LoginPage
      },
      {
        path: 'register', 
        element: <RegisterPage />, // '/register' renders RegisterPage
      },
      {
        path: 'seller/products/new',
        element: <AddProductPage />, // For adding a new product (seller only)
      },
      {
        path: 'product/:id', // Dynamic route with parameter :id
        element: <ProductDetailPage />, // Example: '/product/123' => ProductDetailPage can access id=123 via useParams()
      },
      {
        path: 'cart',
        element: <CartPage />, // Shopping cart page
      },
      {
        path: 'orders',
        element: <OrderHistoryPage />, // Customer order history page
      },
      {
        path: 'seller/dashboard',
        element: <SellerDashboardPage />, // Seller analytics dashboard
      },
      {
        path: 'seller/orders',
        element: <SellerOrdersPage />, // Seller can view all received orders
      },
      {
        path: 'seller/inventory',
        element: <SellerInventoryPage />, // Seller inventory management page
      },
      {
        path: 'seller/products/edit/:id', // Dynamic route with :id
        element: <EditProductPage />, // Example: '/seller/products/edit/abc123' => EditProductPage gets id=abc123
      },
    ],
  },
]);

// RouterProvider connects the router configuration to the React app
// Handles all routing logic, URL matching, nested routes, and renders appropriate components
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} /> 
  </React.StrictMode>,
);
