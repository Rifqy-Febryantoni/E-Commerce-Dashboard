import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api';
import type { Product, ProductImage } from '../types';

// --- Helper to build image URL ---
const getImageUrl = (path: string) => {
  if (!path) return ''; // Placeholder empty if no image
  const cleanPath = path.replace(/\\/g, '/'); // Normalize slashes
  return cleanPath.startsWith('http') ? cleanPath : `http://localhost:3000/${cleanPath}`;
};

export default function EditProductPage() {
  const { id } = useParams(); // Get product ID from URL
  const navigate = useNavigate(); // For redirecting
  const [loading, setLoading] = useState(true); // Loading state for fetch

  // --- Form States ---
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [category, setCategory] = useState('');

  // --- Image States ---
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]); // Already uploaded images
  const [newImages, setNewImages] = useState<FileList | null>(null); // New images to upload

  // --- Fetch product data from API ---
  const fetchProduct = async () => {
    try {
      // Fetch all products (replace with GET /products/:id if available)
      const response = await api.get(`/products?search=`); 
      const found = response.data.data.find((p: Product) => p.id === id);

      if (found) {
        // Populate form state with fetched product
        setName(found.name);
        setDescription(found.description);
        setPrice(found.price.toString());
        setStockQuantity(found.stockQuantity.toString());
        setCategory(found.category);
        setExistingImages(found.images);
      } else {
        alert('Product not found');
        navigate('/seller/inventory'); // Redirect if product doesn't exist
      }
    } catch (error) {
      console.error('Error fetching product', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch product on mount or when id changes
  useEffect(() => {
    fetchProduct();
  }, [id]);

  // --- Delete an existing image ---
  const handleDeleteImage = async (imageId: string) => {
    if (!confirm("Delete this image?")) return;
    try {
      await api.delete(`/products/images/${imageId}`);
      // Remove from local state immediately
      setExistingImages(existingImages.filter(img => img.id !== imageId));
    } catch (error) {
      alert("Failed to delete image");
    }
  };

  // --- Submit updated product ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('stockQuantity', stockQuantity);
    formData.append('category', category);

    // Append new images if any
    if (newImages) {
      for (let i = 0; i < newImages.length; i++) {
        formData.append('images', newImages[i]);
      }
    }

    try {
      // Send PATCH request with FormData
      await api.patch(`/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      alert('Product Updated Successfully!');
      navigate('/seller/inventory'); // Redirect back to inventory
    } catch (error) {
      console.error('Failed to update', error);
      alert('Failed to update product');
    }
  };

  if (loading) return <div className="p-10 text-center">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 shadow-md rounded-lg mt-10">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">Edit Product</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Product Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Product Name</label>
          <input 
            type="text" 
            required 
            value={name} 
            onChange={e => setName(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" 
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea 
            required 
            value={description} 
            onChange={e => setDescription(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" 
          />
        </div>

        {/* Price and Stock */}
        <div className="grid grid-cols-2 gap-4">
          {/* Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Price (Rp)</label>
            <input 
              type="number" 
              step="1000"
              required 
              value={price} 
              onChange={(e) => {
                const val = parseInt(e.target.value);
                if (isNaN(val) || val >= 0) setPrice(e.target.value);
              }}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" 
            />
          </div>
          {/* Stock */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Stock</label>
            <input 
              type="number" 
              required 
              value={stockQuantity} 
              onChange={e => setStockQuantity(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" 
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <select 
            value={category} 
            onChange={e => setCategory(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
          >
            <option value="Electronics">Electronics</option>
            <option value="Furniture">Furniture</option>
            <option value="Clothing">Clothing</option>
            <option value="Food">Food</option>
            <option value="General">General</option>
          </select>
        </div>

        {/* --- IMAGE MANAGEMENT --- */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Current Images</label>
          <div className="flex flex-wrap gap-4 mb-4">
            {existingImages.map(img => (
              <div key={img.id} className="relative group w-24 h-24 border rounded-md overflow-hidden">
                <img src={getImageUrl(img.path)} alt="Product" className="w-full h-full object-cover" />
                {/* Delete Button */}
                <button 
                  type="button"
                  onClick={() => handleDeleteImage(img.id)}
                  className="absolute top-0 right-0 bg-red-600 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  X
                </button>
              </div>
            ))}
          </div>

          {/* Add New Images */}
          <label className="block text-sm font-medium text-gray-700">Add New Images</label>
          <input 
            type="file" 
            multiple 
            accept="image/*"
            onChange={e => setNewImages(e.target.files)}
            className="mt-1 block w-full text-sm text-gray-500 
              file:mr-4 file:py-2 file:px-4 file:rounded-full 
              file:border-0 file:text-sm file:font-semibold 
              file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100" 
          />
        </div>

        {/* Buttons */}
        <div className="flex space-x-4 pt-4">
          <button 
            type="button" 
            onClick={() => navigate('/seller/inventory')} 
            className="flex-1 py-2 px-4 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="flex-1 bg-cyan-600 text-white py-2 px-4 rounded-md hover:bg-cyan-700"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
