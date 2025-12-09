import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import type { Product } from '../types';
import { AuthContext } from '../context/AuthContext';

// Converts backend image path to full URL for <img> src, with placeholder if missing
const getImageUrl = (path: string) => {
  if (!path) return 'https://via.placeholder.com/300?text=No+Image';
  const cleanPath = path.replace(/\\/g, '/');
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

export function HomePage() {
  const { user, isSeller } = useContext(AuthContext) || {}; // AuthContext provides user and role
  const navigate = useNavigate();
  
  const [products, setProducts] = useState<Product[]>([]); // Fetched products
  const [loading, setLoading] = useState(true);

  // Filter states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('');
  const [order, setOrder] = useState('ASC');
  
  // Pagination states
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 9;

  // Modal states for Add to Cart
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Fetch products when filters, sorting, or page changes
  useEffect(() => {
    fetchProducts();
  }, [search, category, minPrice, maxPrice, sort, order, page]);

  // Fetch products from backend with filters, sorting, and pagination
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (minPrice) params.append('minPrice', minPrice);
      if (maxPrice) params.append('maxPrice', maxPrice);
      if (sort) { params.append('sort', sort); params.append('order', order); }

      const response = await api.get(`/products?${params.toString()}`);
      setProducts(response.data.data); // Save fetched products
      setTotal(response.data.total);   // Save total count for pagination
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  };

  // Open modal to add product to cart
  const openAddToCartModal = (product: Product) => {
    if (!user) return alert('Please login to buy items');
    if (isSeller) return alert('Sellers cannot buy items');
    
    setSelectedProduct(product);
    setQuantity(1); // Reset quantity
  };

  // Confirm adding selected product to cart via API
  const confirmAddToCart = async () => {
    if (!selectedProduct) return;
    try {
      await api.post('/cart/add', { 
        productId: selectedProduct.id, 
        quantity: quantity 
      });
      setSelectedProduct(null); // Close modal
      navigate('/cart');        // Redirect to cart
    } catch (error) {
      alert('Failed to add to cart');
    }
  };

  const totalPages = Math.ceil(total / limit); // Calculate total pages for pagination

  return (
    <div className="space-y-6 relative">

      {/* Filters Section */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search input */}
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="px-3 py-2 border rounded-md w-full" />
        {/* Category filter */}
        <select value={category} onChange={e => setCategory(e.target.value)} className="px-3 py-2 border rounded-md w-full">
          <option value="">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Furniture">Furniture</option>
          <option value="Clothing">Clothing</option>
          <option value="Food">Food</option>
          <option value="General">General</option>
        </select>
        {/* Price range */}
        <div className="flex space-x-2">
          <input type="number" value={minPrice} onChange={e => { const val = parseInt(e.target.value); if (isNaN(val) || val >= 0) setMinPrice(e.target.value); }} placeholder="Min Rp" min="0" step="1000" className="px-2 py-2 border rounded-md w-1/2" />
          <input type="number" value={maxPrice} onChange={e => { const val = parseInt(e.target.value); if (isNaN(val) || val >= 0) setMaxPrice(e.target.value); }} placeholder="Max Rp" min="0" step="1000" className="px-2 py-2 border rounded-md w-1/2" />
        </div>
        {/* Sort and order */}
        <div className="flex space-x-2">
          <select value={sort} onChange={e => setSort(e.target.value)} className="px-3 py-2 border rounded-md w-2/3">
            <option value="">No Sort</option>
            <option value="price">Price</option>
            <option value="name">Name</option>
            <option value="newest">Newest</option>
          </select>
          <select value={order} onChange={e => setOrder(e.target.value)} className="px-3 py-2 border rounded-md w-1/3">
            <option value="ASC">Asc</option>
            <option value="DESC">Desc</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? <div className="text-center py-10">Loading...</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map(product => (
            <div key={product.id} className="bg-white border rounded-lg shadow-md overflow-hidden hover:shadow-lg flex flex-col">
              <Link to={`/product/${product.id}`} className="block flex-1">
                <div className="h-64 bg-gray-200 w-full flex items-center justify-center overflow-hidden relative">
                  <img src={product.images?.length ? getImageUrl(product.images[0].path) : 'https://via.placeholder.com/300?text=No+Image'} alt={product.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" onError={e => { (e.target as HTMLImageElement).style.display='none'; (e.target as HTMLImageElement).parentElement!.innerText='No Image'; }} />
                  {product.stockQuantity <= 0 && <div className="absolute top-0 right-0 bg-red-600 text-white text-xs font-bold px-2 py-1">SOLD OUT</div>}
                </div>
                <div className="p-4">
                  <div className="text-xs text-cyan-600 font-bold uppercase tracking-wide">{product.category}</div>
                  <h3 className="mt-1 text-lg font-bold text-gray-900 truncate">{product.name}</h3>
                  <p className="text-gray-500 text-sm line-clamp-2 mt-1">{product.description}</p>
                </div>
              </Link>
              <div className="px-4 pb-4 mt-auto flex items-center justify-between">
                <span className="text-xl font-bold text-gray-900">Rp {product.price.toLocaleString('id-ID')}</span>
                <button onClick={() => openAddToCartModal(product)} disabled={product.stockQuantity <= 0} className={`px-4 py-2 text-white text-sm font-medium rounded-md shadow-sm transition-colors ${product.stockQuantity>0?'bg-cyan-600 hover:bg-cyan-700':'bg-gray-400 cursor-not-allowed'}`}>
                  {product.stockQuantity>0?'Add to Cart':'Out of Stock'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex justify-center space-x-4 mt-8">
        <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="px-4 py-2 border rounded-md bg-white disabled:opacity-50">Previous</button>
        <span className="px-4 py-2 font-medium">Page {page} of {Math.max(1,totalPages)}</span>
        <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages} className="px-4 py-2 border rounded-md bg-white disabled:opacity-50">Next</button>
      </div>

      {/* Quantity Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-4 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Add to Cart</h2>
            <div className="flex items-start space-x-4 mb-6">
              <div className="h-20 w-20 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                <img src={selectedProduct.images?.length ? getImageUrl(selectedProduct.images[0].path):''} className="w-full h-full object-cover" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{selectedProduct.name}</h3>
                <p className="text-gray-500 text-sm">${selectedProduct.price} per unit</p>
                <p className="text-xs text-gray-400 mt-1">Stock: {selectedProduct.stockQuantity}</p>
              </div>
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
              <input type="number" min={1} max={selectedProduct.stockQuantity} value={quantity} onChange={e=>setQuantity(Math.min(parseInt(e.target.value)||1, selectedProduct.stockQuantity))} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500" />
            </div>
            <div className="flex justify-between items-center border-t pt-4 mb-6">
              <span className="text-gray-600">Total Price:</span>
              <span className="text-2xl font-bold text-cyan-600">${(selectedProduct.price*quantity).toFixed(2)}</span>
            </div>
            <div className="flex space-x-3">
              <button onClick={()=>setSelectedProduct(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">Cancel</button>
              <button onClick={confirmAddToCart} className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-md hover:bg-cyan-700 font-medium">Confirm Add</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
