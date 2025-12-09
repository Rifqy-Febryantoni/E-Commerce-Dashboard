import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import type { DashboardData } from '../types';

export default function SellerDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null); // Dashboard data from backend
  const [loading, setLoading] = useState(true); // Loading state

  // --- Fetch dashboard data on component mount ---
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get('/dashboard'); // API call to fetch dashboard data
        setData(response.data); // Store data in state
      } catch (error) {
        console.error('Failed to fetch dashboard', error); // Log error if request fails
      } finally {
        setLoading(false); // Stop loading regardless of success/failure
      }
    };
    fetchDashboard();
  }, []);

  // --- Show loading or error states ---
  if (loading) return <div className="p-10 text-center">Loading Dashboard...</div>;
  if (!data) return <div className="p-10 text-center">Failed to load data.</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">

      {/* --- Dashboard Header --- */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Seller Dashboard</h1>
        <Link 
          to="/seller/orders" 
          className="bg-cyan-600 text-white px-4 py-2 rounded-md hover:bg-cyan-700"
        >
          Manage Orders →
        </Link>
      </div>

      {/* --- Stats Cards: Revenue, Orders, Low Stock --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Revenue */}
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
          <p className="text-sm font-medium text-gray-500">Total Revenue</p>
          <p className="text-3xl font-bold text-gray-900">
            Rp {data.totalRevenue.toLocaleString('id-ID')}
          </p>
        </div>
        {/* Total Orders */}
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
          <p className="text-sm font-medium text-gray-500">Total Orders</p>
          <p className="text-3xl font-bold text-gray-900">{data.totalOrders}</p>
        </div>
        {/* Low Stock Items */}
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
          <p className="text-sm font-medium text-gray-500">Low Stock Items</p>
          <p className="text-3xl font-bold text-gray-900">{data.lowStockItems.length}</p>
        </div>
      </div>

      {/* --- Top Selling Products & Low Stock Alerts --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Top Selling Products */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Top Selling Products</h3>
          {data.topSellingProducts.length === 0 ? (
            <p className="text-gray-500">No sales yet.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {data.topSellingProducts.map((item, idx) => (
                <li key={idx} className="py-3 flex justify-between">
                  <span className="text-gray-700">{item.name}</span>
                  <span className="font-semibold text-gray-900">{item.totalSold} sold</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Low Stock Alerts</h3>
          {data.lowStockItems.length === 0 ? (
            <p className="text-gray-500 text-green-600">All stock levels are healthy.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {data.lowStockItems.map((item) => (
                <li key={item.id} className="py-3 flex justify-between text-red-600">
                  <span>{item.name}</span>
                  <span className="font-bold">{item.stockQuantity} left</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* --- Daily Sales Chart (Last 7 Days) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Daily Sales Trend (Last 7 Days)</h3>

        {/* Chart Container */}
        <div className="flex items-end justify-around h-64 space-x-4 border-b border-gray-200 pb-2">
          {data.dailySales.length === 0 ? (
            <p className="text-gray-500 w-full text-center self-center">No sales data for chart.</p>
          ) : (
            data.dailySales.map((day) => (
              <div key={day.date} className="flex flex-col items-center w-full h-full justify-end group">
                
                {/* Bar representing revenue */}
                <div 
                  className="w-full max-w-[3rem] bg-cyan-500 hover:bg-cyan-600 rounded-t-md transition-all duration-500 relative group-hover:shadow-lg"
                  style={{ 
                    height: `${Math.max((day.revenue / (data.totalRevenue || 1)) * 100, 5)}%` // Scaled bar height
                  }}
                >
                  {/* Tooltip showing revenue in Rp */}
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Rp {day.revenue.toLocaleString('id-ID')}
                  </div>
                </div>

                {/* Bar labels */}
                <div className="text-center mt-2">
                  <p className="text-xs text-gray-500">{day.date.slice(5)}</p>
                  <p className="text-xs font-bold text-gray-900">Rp {day.revenue.toLocaleString('id-ID')}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
