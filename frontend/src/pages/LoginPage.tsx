import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { AuthContext } from '../context/AuthContext';

export function LoginPage() {
  const auth = useContext(AuthContext); // Access global authentication state
  const [email, setEmail] = useState(''); // Email input state
  const [password, setPassword] = useState(''); // Password input state
  const [error, setError] = useState(''); // To display login errors
  const navigate = useNavigate(); // For redirecting after login

  // Form submission logic
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Prevent default form submission
    setError(''); // Clear previous errors

    try {
      // 1. Send POST request to backend login endpoint
      const response = await api.post('/auth/login', { email, password });
      
      // 2. Update global auth state with JWT token
      if (auth) {
        auth.login(response.data.access_token); // Calls AuthProvider.login()
      }

      // 3. Notify user and redirect
      alert('Login Successful!');
      navigate('/'); // Redirect to Home page
    } catch (err: any) {
      console.error('Login failed:', err);
      // Display backend-provided error message or fallback message
      setError(err.response?.data?.message || 'Login failed.');
    }
  };

  return (
    <div className="flex justify-center items-center min-h-[80vh]">
      <div className="w-full max-w-md bg-white p-8 border border-gray-200 rounded-lg shadow-lg">
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-6">
          Sign In
        </h2>
        
        {/* Display error messages */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Login form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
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

          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)} // Update state
              className="mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm"
            />
          </div>

          {/* Submit button */}
          <button
            type="submit"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
          >
            Sign In
          </button>
        </form>

        {/* Link to Registration page */}
        <p className="mt-6 text-center text-sm text-gray-600">
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-cyan-600 hover:text-cyan-500">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
