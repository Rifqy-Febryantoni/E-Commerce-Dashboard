import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import type { ProductImage } from '../types';

// --- Helper to get image URL ---
const getImageUrl = (path: string) => {
  if (!path) return 'https://via.placeholder.com/100?text=No+Image'; // Placeholder if no image
  const cleanPath = path.replace(/\\/g, '/'); // Normalize slashes
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

// --- Interfaces ---
interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: {
    name: string;
    images: ProductImage[];
  };
}

interface Order {
  id: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]); // List of orders
  const [loading, setLoading] = useState(true); // Loading state

  // --- Filter & Pagination States ---
  const [status, setStatus] = useState(''); // Filter by status
  const [startDate, setStartDate] = useState(''); // Filter start date
  const [endDate, setEndDate] = useState(''); // Filter end date
  const [page, setPage] = useState(1); // Current page
  const [total, setTotal] = useState(0); // Total number of orders
  const limit = 4; // Orders per page (for pagination)

  // --- Fetch orders on page/filter change ---
  useEffect(() => {
    fetchOrders();
  }, [page, status, startDate, endDate]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      
      // Build query params
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (status) params.append('status', status);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await api.get(`/orders/history?${params.toString()}`);
      
      // Set orders and total count from API response
      setOrders(response.data.data);
      setTotal(response.data.total);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  // --- Cancel an order ---
  const handleCancel = async (orderId: string) => {
    if(!confirm("Are you sure you want to cancel this order?")) return;
    try {
      await api.patch(`/orders/${orderId}/cancel`);
      alert("Order Cancelled");
      fetchOrders(); // Refresh order list
    } catch (error) {
      alert("Failed to cancel order");
    }
  }

  const totalPages = Math.ceil(total / limit); // Calculate total pages

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">My Order History</h1>
      
      {/* --- Filters --- */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-wrap gap-4 items-end">
        {/* Status Filter */}
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select 
                value={status} 
                onChange={(e) => { setStatus(e.target.value); setPage(1); }} // Reset page on filter change
                className="px-3 py-2 border rounded-md"
            >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
            </select>
        </div>
        {/* Start Date Filter */}
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input 
                type="date" 
                value={startDate} 
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                className="px-3 py-2 border rounded-md"
            />
        </div>
        {/* End Date Filter */}
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input 
                type="date" 
                value={endDate} 
                onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                className="px-3 py-2 border rounded-md"
            />
        </div>
        {/* Clear Filters */}
        <button 
            onClick={() => { setStatus(''); setStartDate(''); setEndDate(''); setPage(1); }}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 underline"
        >
            Clear Filters
        </button>
      </div>

      {/* --- Order List --- */}
      {loading ? (
        <div className="text-center py-10">Loading...</div>
      ) : (
        <div className="space-y-6">
          {orders.length === 0 ? (
             <div className="text-center text-gray-500 py-10">No orders found.</div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                {/* Order Header */}
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-500">
                      Order ID: <span className="font-mono text-gray-700">{order.id.slice(0,8)}...</span>
                    </p>
                    <p className="text-sm text-gray-500">
                      Placed on: {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">Rp {order.totalPrice.toLocaleString('id-ID')}</p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${order.status === 'delivered' ? 'bg-green-100 text-green-800' : 
                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' : 
                        'bg-yellow-100 text-yellow-800'}`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Order Items */}
                <div className="px-6 py-4">
                  <ul className="divide-y divide-gray-200">
                    {order.items.map((item) => (
                      <li key={item.id} className="py-4 flex items-center">
                        {/* Product Image */}
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                          <img 
                            src={item.product?.images?.length > 0 ? getImageUrl(item.product.images[0].path) : 'https://via.placeholder.com/100'} 
                            alt={item.product?.name || 'Product'} 
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                        {/* Product Info */}
                        <div className="ml-4 flex-1">
                          <h4 className="text-sm font-medium text-gray-900">{item.product?.name || 'Unknown Product'}</h4>
                          <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                        </div>
                        {/* Item Price */}
                        <div className="ml-4 text-sm font-medium text-gray-900">
                          Rp {item.price.toLocaleString('id-ID')}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                
                {/* Cancel button only for pending orders */}
                {order.status === 'pending' && (
                    <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end">
                        <button 
                            onClick={() => handleCancel(order.id)}
                            className="text-red-600 hover:text-red-800 text-sm font-semibold"
                        >
                            Cancel Order
                        </button>
                    </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* --- Pagination Controls --- */}
      <div className="flex justify-center space-x-4 mt-8">
        <button 
          onClick={() => setPage(p => Math.max(1, p - 1))} 
          disabled={page === 1} 
          className="px-4 py-2 border rounded-md bg-white disabled:opacity-50"
        >
          Previous
        </button>
        <span className="px-4 py-2">Page {page} of {Math.max(1, totalPages)}</span>
        <button 
          onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
          disabled={page >= totalPages} 
          className="px-4 py-2 border rounded-md bg-white disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
