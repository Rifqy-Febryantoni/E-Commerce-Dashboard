import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

function RegisterPage() {
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSeller, setIsSeller] = useState(false); // Checkbox to register as seller
  const [error, setError] = useState(''); // To display backend errors
  const navigate = useNavigate(); // For redirecting after successful registration

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Prevent default form submission
    setError(''); // Clear previous errors

    try {
      // 1. Send POST request to backend to register user
      await api.post('/auth/register', {
        email,
        password,
        role: isSeller ? 'seller' : 'customer', // Backend expects role
      });

      // 2. Notify user of success and redirect
      alert('Registration Successful! Please sign in.');
      navigate('/login'); // Go to login page
      
    } catch (err: any) {
      console.error('Registration failed:', err);
      // Display backend error message or fallback message
      setError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="flex justify-center items-center min-h-[80vh]">
      <div className="w-full max-w-md bg-white p-8 border border-gray-200 rounded-lg shadow-lg">
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-6">
          Create an Account
        </h2>

        {/* Display error if exists */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Email Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)} // Update state
              className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm"
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)} // Update state
              className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm"
            />
          </div>
          
          {/* Checkbox to select Seller role */}
          <div className="flex items-center">
            <input
              id="isSeller"
              type="checkbox"
              checked={isSeller}
              onChange={(e) => setIsSeller(e.target.checked)} // Update state
              className="h-4 w-4 text-cyan-600 focus:ring-cyan-500 border-gray-300 rounded"
            />
            <label htmlFor="isSeller" className="ml-2 block text-sm text-gray-900">
              Register as a <strong>Seller</strong>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
          >
            Register
          </button>
        </form>
        
        {/* Link to Login page */}
        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-cyan-600 hover:text-cyan-500">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
