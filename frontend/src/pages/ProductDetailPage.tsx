import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import type { Product } from '../types';
import { AuthContext } from '../context/AuthContext';

// Helper function to normalize image paths
const getImageUrl = (path: string) => {
  if (!path) return 'https://via.placeholder.com/300?text=No+Image';
  const cleanPath = path.replace(/\\/g, '/');
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

export default function ProductDetailPage() {
  const { id } = useParams(); // Get the product ID from URL
  const navigate = useNavigate(); // Redirect after adding to cart
  const { user, isSeller } = useContext(AuthContext) || {}; // Global auth state

  // Product and UI state
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');
  
  // Modal state for quantity selection
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Fetch product details when component mounts or id changes
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const allResponse = await api.get(`/products?search=`); // Get all products
        const found = allResponse.data.data.find((p: Product) => p.id === id);
        if (found) {
          setProduct(found);
          if (found.images.length > 0) setSelectedImage(getImageUrl(found.images[0].path));
        }
      } catch (error) {
        console.error("Error fetching product", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  // 1. Handle "Add to Cart" button click
  const handleAddToCartClick = () => {
    if (!user) return alert('Please login to buy items'); // Must be logged in
    if (isSeller) return alert('Sellers cannot buy items'); // Sellers cannot buy

    setQuantity(1); // Reset quantity
    setIsModalOpen(true); // Open modal
  };

  // 2. Confirm adding to cart
  const confirmAddToCart = async () => {
    if (!product) return;
    try {
      await api.post('/cart/add', { productId: product.id, quantity });
      setIsModalOpen(false); // Close modal
      navigate('/cart'); // Redirect to cart page
    } catch (error) {
      alert('Failed to add to cart');
    }
  };

  // Render loading state or "product not found"
  if (loading) return <div className="p-10 text-center">Loading...</div>;
  if (!product) return <div className="p-10 text-center">Product not found</div>;

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white shadow-lg rounded-lg mt-10 relative">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* --- LEFT: Image gallery --- */}
        <div className="space-y-4">
          <div className="h-96 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border">
            {selectedImage ? (
              <img src={selectedImage} alt={product.name} className="h-full w-full object-contain" />
            ) : (
              <span className="text-gray-400">No Image</span>
            )}
          </div>

          {/* Thumbnails: select main image */}
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {product.images.map((img, index) => {
              const url = getImageUrl(img.path);
              return (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(url)} // Switch selected image
                  className={`h-20 w-20 rounded-md border-2 flex-shrink-0 overflow-hidden ${selectedImage === url ? 'border-cyan-600' : 'border-transparent'}`}
                >
                  <img src={url} alt={`View ${index}`} className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>

        {/* --- RIGHT: Product details --- */}
        <div>
          <div className="text-sm text-cyan-600 font-bold uppercase tracking-wider mb-1">{product.category}</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{product.name}</h1>
          <p className="text-3xl font-semibold text-gray-900 mb-6">Rp {product.price.toLocaleString('id-ID')}</p>
          <div className="prose text-gray-500 mb-8">
            <p>{product.description}</p>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <p className="mb-4">
              <span className="font-semibold text-gray-700">Availability:</span> 
              <span className={product.stockQuantity > 0 ? "text-green-600 ml-2" : "text-red-600 ml-2"}>
                {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of Stock'}
              </span>
            </p>
            <p className="text-xs text-gray-400 mb-8">SKU: {product.sku}</p>

            <button
              onClick={handleAddToCartClick} // Open modal
              disabled={product.stockQuantity <= 0}
              className={`w-full py-4 px-8 rounded-md text-white font-bold text-lg shadow-md transition-colors ${product.stockQuantity > 0 ? 'bg-cyan-600 hover:bg-cyan-700' : 'bg-gray-400 cursor-not-allowed'}`}
            >
              {product.stockQuantity > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>
        </div>
      </div>

      {/* --- ADD TO CART MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-4 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Add to Cart</h2>
            
            <div className="flex items-start space-x-4 mb-6">
              <div className="h-20 w-20 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                <img src={selectedImage} className="w-full h-full object-cover" alt="thumbnail" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{product.name}</h3>
                <p className="text-gray-500 text-sm">Rp {product.price.toLocaleString('id-ID')} per unit</p>
                <p className="text-xs text-gray-400 mt-1">Stock: {product.stockQuantity}</p>
              </div>
            </div>

            {/* Quantity input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
              <input 
                type="number" 
                min="1" 
                max={product.stockQuantity}
                value={quantity}
                onChange={(e) => setQuantity(Math.min(parseInt(e.target.value) || 1, product.stockQuantity))} // Limit quantity
                className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500"
              />
            </div>

            {/* Total price display */}
            <div className="flex justify-between items-center border-t pt-4 mb-6">
              <span className="text-gray-600">Total Price:</span>
              <span className="text-2xl font-bold text-cyan-600">
                Rp {(product.price * quantity).toLocaleString('id-ID')}
              </span>
            </div>

            {/* Modal actions */}
            <div className="flex space-x-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 border text-gray-700 rounded-md hover:bg-gray-50">Cancel</button>
              <button onClick={confirmAddToCart} className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-md hover:bg-cyan-700 font-medium">Confirm Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
