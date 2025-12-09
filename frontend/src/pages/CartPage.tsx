import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import type { ProductImage } from '../types';

// Utility function to generate image URL
const getImageUrl = (path: string) => {
  if (!path) return 'https://via.placeholder.com/300?text=No+Image';
  const cleanPath = path.replace(/\\/g, '/'); // Replace backslashes with forward slashes
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

// Type definitions for cart items
interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    stockQuantity: number; // Needed to prevent buying more than stock
    images: ProductImage[];
  };
}

// Type definition for the entire cart
interface Cart {
  id: string;
  items: CartItem[];
  total: number;
}

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null); // Current cart data
  const [loading, setLoading] = useState(true);       // Loading state while fetching
  const navigate = useNavigate();                     // React-router navigation

  // Checkout modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [address, setAddress] = useState('');        // Shipping address input
  const [isSubmitting, setIsSubmitting] = useState(false); // Disable submit while processing

  // Fetch cart data on component mount
  useEffect(() => {
    fetchCart();
  }, []);

  // Function to fetch cart data from API
  const fetchCart = async () => {
    try {
      const response = await api.get('/cart');
      setCart(response.data);
    } catch (error) {
      console.error('Failed to fetch cart', error);
    } finally {
      setLoading(false); // Hide loading spinner
    }
  };

  // Remove an item from cart
  const handleRemove = async (itemId: string) => {
    if (!confirm('Remove this item?')) return; // Confirmation dialog
    try {
      await api.delete(`/cart/item/${itemId}`);
      fetchCart(); // Refresh cart after removal
    } catch (error) {
      alert('Failed to remove item');
    }
  };

  // Update quantity with stock validation
  const handleQuantityChange = async (itemId: string, newQuantity: number, maxStock: number) => {
    if (newQuantity < 1) return;                // Minimum 1
    if (newQuantity > maxStock) {               // Prevent exceeding stock
        alert(`Only ${maxStock} items in stock`);
        return;
    }

    try {
        // Optimistic UI update: instantly update quantity locally
        setCart(prev => prev && ({
            ...prev,
            items: prev.items.map(item =>
                item.id === itemId ? { ...item, quantity: newQuantity } : item
            )
        }));

        // Send updated quantity to backend
        await api.patch(`/cart/item/${itemId}`, { quantity: newQuantity });
        fetchCart(); // Refresh cart total
    } catch (error) {
        console.error("Failed to update quantity");
        fetchCart(); // Revert changes if API fails
    }
  };

  // Checkout handler
  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return alert("Address is required"); // Validate address

    setIsSubmitting(true);
    try {
      await api.post('/orders/checkout', { shippingAddress: address });
      alert('Order Placed Successfully!');
      setCart(null);              // Clear cart
      setIsCheckoutOpen(false);   // Close modal
      navigate('/orders');        // Redirect to orders page
    } catch (error) {
      alert('Checkout Failed');
      setIsSubmitting(false);
    }
  };

  // Display loading
  if (loading) return <div className="p-8 text-center">Loading Cart...</div>;

  // Display empty cart
  if (!cart || cart.items.length === 0) 
    return <div className="p-8 text-center text-gray-500">Your cart is empty.</div>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-md rounded-lg mt-10 relative">
      <h1 className="text-2xl font-bold mb-6 border-b pb-4">Shopping Cart</h1>
      
      {/* Cart items */}
      <div className="space-y-4">
        {cart.items.map((item) => (
          <div key={item.id} className="flex items-center justify-between border-b pb-4">
            
            {/* Product info */}
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 bg-gray-100 rounded-md overflow-hidden">
                 {item.product.images && item.product.images.length > 0 ? (
                    <img 
                      src={getImageUrl(item.product.images[0].path)} 
                      alt={item.product.name} 
                      className="h-full w-full object-cover" 
                    />
                 ) : (
                    <div className="h-full w-full flex items-center justify-center text-xs text-gray-400">No Img</div>
                 )}
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{item.product.name}</h3>
                <p className="text-sm text-gray-500">Price: Rp {item.product.price.toLocaleString('id-ID')}</p>
                <p className="text-xs text-gray-400">Stock: {item.product.stockQuantity}</p>
              </div>
            </div>
            
            {/* Quantity & Remove */}
            <div className="flex items-center space-x-6">
              
              {/* Quantity controls */}
              <div className="flex items-center border border-gray-300 rounded-md">
                <button 
                    className="px-2 py-1 text-gray-600 hover:bg-gray-100"
                    onClick={() => handleQuantityChange(item.id, item.quantity - 1, item.product.stockQuantity)}
                >
                    -
                </button>
                <input 
                    type="number" 
                    className="w-12 text-center border-none focus:ring-0 p-1 text-sm"
                    value={item.quantity}
                    min="1"
                    max={item.product.stockQuantity}
                    readOnly // Force use of buttons
                />
                <button 
                    className="px-2 py-1 text-gray-600 hover:bg-gray-100"
                    onClick={() => handleQuantityChange(item.id, item.quantity + 1, item.product.stockQuantity)}
                >
                    +
                </button>
              </div>

              {/* Subtotal */}
              <span className="font-bold text-gray-900 w-20 text-right">
                Rp {(item.product.price * item.quantity).toLocaleString('id-ID')}
              </span>
              
              {/* Remove item */}
              <button 
                onClick={() => handleRemove(item.id)} 
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cart total & checkout */}
      <div className="mt-8 flex justify-end items-center space-x-4">
        <div className="text-xl font-bold text-gray-900">
          Total: Rp {cart.total.toLocaleString('id-ID')}
        </div>
        <button 
          onClick={() => setIsCheckoutOpen(true)}
          className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 shadow-sm"
        >
          Proceed to Checkout
        </button>
      </div>

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-4 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Checkout</h2>
            <p className="text-gray-500 mb-4 text-sm">
              Please enter your shipping details to complete the order.
            </p>
            
            <form onSubmit={handleCheckout}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Address</label>
                <textarea 
                  required
                  rows={3}
                  disabled={isSubmitting}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Main St, City, Country..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500 disabled:bg-gray-100"
                />
              </div>

              <div className="flex justify-between items-center border-t pt-4 mb-6">
                <span className="text-gray-600">Order Total:</span>
                <span className="text-2xl font-bold text-green-600">
                  Rp {cart.total.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="flex space-x-3">
                <button 
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsCheckoutOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium disabled:opacity-50 flex justify-center"
                >
                  {isSubmitting ? 'Processing...' : 'Place Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
