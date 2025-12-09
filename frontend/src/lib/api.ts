import axios from 'axios';

// --- Axios instance pointing to backend ---
const api = axios.create({
  baseURL: 'http://localhost:3000', // Base URL for all API calls
  headers: {
    'Content-Type': 'application/json', // Default content type
  },
});

// --- Request Interceptor: adds JWT token to every request ---
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token'); // Retrieve token from localStorage
  if (token) {
    config.headers.Authorization = `Bearer ${token}`; // Attach Authorization header
  }
  return config; // Return modified config to axios
});

// --- Response Interceptor: handle expired/unauthorized tokens ---
api.interceptors.response.use(
  (response) => response, // If response is OK, just pass it through
  (error) => {
    // Check for 401 Unauthorized errors
    if (error.response && error.response.status === 401) {
      // Avoid redirect loops if already on login page
      if (!window.location.pathname.includes('/login')) {
        alert('Session expired. Please login again.'); // Notify user
        localStorage.removeItem('token'); // Remove invalid token
        window.location.href = '/login'; // Force redirect to login
      }
    }
    return Promise.reject(error); // Reject the promise to allow further catch()
  }
);

// --- Utility function to format numbers as Indonesian Rupiah ---
export const formatRupiah = (number: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', // Format as currency
    currency: 'IDR',   // Indonesian Rupiah
    minimumFractionDigits: 0, // No decimals
  }).format(number);
};

export default api;

// 1. api.create(): centralizes base URL and headers for all HTTP calls.
// 2. Request interceptor: automatically injects JWT token into Authorization header so backend can authenticate.
// 3. Response interceptor: detects 401 errors (expired token), clears localStorage, and forces redirect to login.
// 4. formatRupiah(): helper function to display prices properly for Indonesian locale (IDR) in UI.
