import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import type { Product } from '../types';

// Helper to fix image paths
const getImageUrl = (path: string) => {
  if (!path) return 'https://via.placeholder.com/100?text=No+Image';
  const cleanPath = path.replace(/\\/g, '/');
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

export default function SellerInventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Local state to track edits before saving
  const [stockUpdates, setStockUpdates] = useState<{ [key: string]: number }>({});

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      // Retrieve all products (pagination limit high to see all for management)
      const response = await api.get('/products?limit=100');
      setProducts(response.data.data);
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStockChange = (id: string, value: string) => {
    const qty = parseInt(value);
    if (!isNaN(qty) && qty >= 0) {
      setStockUpdates({ ...stockUpdates, [id]: qty });
    }
  };

  const saveStock = async (id: string) => {
    const newStock = stockUpdates[id];
    if (newStock === undefined) return;

    try {
      await api.patch(`/products/${id}`, { stockQuantity: newStock });
      alert('Stock updated!');
      fetchProducts(); // Refresh data
      
      // Clear local state for this item
      const newUpdates = { ...stockUpdates };
      delete newUpdates[id];
      setStockUpdates(newUpdates);
    } catch (error) {
      alert('Failed to update stock');
    }
  };

  const markOutOfStock = async (id: string) => {
    if (!confirm("Are you sure you want to mark this as Out of Stock (0)?")) return;
    try {
      await api.patch(`/products/${id}`, { stockQuantity: 0 });
      alert('Marked as Out of Stock');
      fetchProducts();
    } catch (error) {
      alert('Failed to update');
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Permanently delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts(products.filter(p => p.id !== id));
    } catch (error) {
      alert('Failed to delete');
    }
  };

  if (loading) return <div className="p-10 text-center">Loading Inventory...</div>;

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
        <Link 
          to="/seller/products/new" 
          className="bg-cyan-600 text-white px-4 py-2 rounded-md hover:bg-cyan-700"
        >
          + Add New Product
        </Link>
      </div>
      
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Stock</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Update Stock</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map((product) => (
              <tr key={product.id}>
                {/* Product Info */}
                <td className="px-6 py-4 whitespace-nowrap flex items-center">
                  <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full border bg-gray-100">
                    <img 
                      src={product.images?.length > 0 ? getImageUrl(product.images[0].path) : ''} 
                      alt="" 
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">{product.name}</div>
                    <div className="text-sm text-gray-500">{product.category}</div>
                  </div>
                </td>

                {/* Price */}
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  Rp {product.price.toLocaleString('id-ID')}
                </td>

                {/* Current Stock Display */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    product.stockQuantity < 10 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {product.stockQuantity} units
                  </span>
                </td>

                {/* Update Stock Input */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="number"
                      min="0"
                      className="w-20 border border-gray-300 rounded-md px-2 py-1 text-sm focus:ring-cyan-500 focus:border-cyan-500"
                      placeholder={product.stockQuantity.toString()}
                      value={stockUpdates[product.id] !== undefined ? stockUpdates[product.id] : ''}
                      onChange={(e) => handleStockChange(product.id, e.target.value)}
                    />
                    {stockUpdates[product.id] !== undefined && (
                       <button 
                         onClick={() => saveStock(product.id)}
                         className="text-green-600 hover:text-green-900 text-sm font-medium"
                       >
                         Save
                       </button>
                    )}
                  </div>
                </td>
                {/* Actions */}
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex items-center gap-6"> {/* <--- INCREASED GAP HERE */}
                    
                    {/* Edit Link */}
                    <Link 
                      to={`/seller/products/edit/${product.id}`}
                      className="text-cyan-600 hover:text-cyan-900 font-semibold hover:underline"
                    >
                      Edit
                    </Link>
                    
                    {/* Mark Out of Stock Button */}
                    <button 
                      onClick={() => markOutOfStock(product.id)}
                      className="text-orange-600 hover:text-orange-900 hover:underline"
                      title="Set stock to 0"
                    >
                      Mark Out
                    </button>
                    
                    {/* Delete Button */}
                    <button 
                      onClick={() => deleteProduct(product.id)}
                      className="text-red-600 hover:text-red-900 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
            <div className="p-6 text-center text-gray-500">No products found.</div>
        )}
      </div>
    </div>
  );
}