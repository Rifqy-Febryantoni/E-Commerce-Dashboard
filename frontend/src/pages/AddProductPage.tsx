import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';

export default function AddProductPage() {
  const navigate = useNavigate(); // Used to redirect after successful product creation

  // --- Form state variables ---
  const [name, setName] = useState('');                   // Product name
  const [description, setDescription] = useState('');     // Product description
  const [price, setPrice] = useState('');                 // Price input (string for controlled input)
  const [stockQuantity, setStockQuantity] = useState(''); // Stock quantity input
  const [category, setCategory] = useState('Electronics'); // Default category
  const [images, setImages] = useState<FileList | null>(null); // Product images selected

  // --- Form submit handler ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Prevent default form submission

    // Use FormData for multipart/form-data (necessary for file upload)
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('stockQuantity', stockQuantity);
    formData.append('category', category);

    // Append multiple images if selected
    if (images) {
      for (let i = 0; i < images.length; i++) {
        formData.append('images', images[i]);
      }
    }

    try {
      // Send POST request to create a new product
      await api.post('/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      alert('Product Created!');
      navigate('/'); // Redirect to home page after creation
    } catch (error) {
      console.error('Failed to create product', error);
      alert('Failed to create product'); // Show error to user
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 shadow-md rounded-lg mt-10">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">Add New Product</h1>

      {/* --- Product Form --- */}
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Product Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Product Name</label>
          <input 
            type="text" 
            required 
            value={name} 
            onChange={e => setName(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500" 
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea 
            required 
            value={description} 
            onChange={e => setDescription(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500" 
          />
        </div>

        {/* Price and Stock */}
        <div className="grid grid-cols-2 gap-4">
          {/* Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Price (Rp)</label>
            <input 
              type="number" 
              required 
              min="0" 
              step="1000" 
              value={price} 
              onChange={(e) => {
                const val = parseInt(e.target.value);
                // Only allow positive numbers
                if (isNaN(val) || val >= 0) setPrice(e.target.value);
              }}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500" 
            />
          </div>

          {/* Stock Quantity */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Stock</label>
            <input 
              type="number" 
              required 
              min="0" 
              value={stockQuantity} 
              onChange={e => setStockQuantity(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500" 
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <select 
            value={category} 
            onChange={e => setCategory(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-cyan-500 focus:border-cyan-500"
          >
            <option value="Electronics">Electronics</option>
            <option value="Furniture">Furniture</option>
            <option value="Clothing">Clothing</option>
            <option value="Food">Food</option>
            <option value="General">General</option>
          </select>
        </div>

        {/* Images */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Images (Select Multiple)</label>
          <input 
            type="file" 
            multiple 
            required 
            accept="image/*"
            onChange={e => setImages(e.target.files)}
            className="mt-1 block w-full text-sm text-gray-500 
              file:mr-4 file:py-2 file:px-4 file:rounded-full 
              file:border-0 file:text-sm file:font-semibold 
              file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100" 
          />
        </div>

        {/* Submit Button */}
        <button 
          type="submit" 
          className="w-full bg-cyan-600 text-white py-2 px-4 rounded-md hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
        >
          Create Product
        </button>
      </form>
    </div>
  );
}
