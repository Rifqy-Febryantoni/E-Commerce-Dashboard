import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export function Navbar() {
  // Get authentication state and helper functions from AuthContext
  const auth = useContext(AuthContext); 
  const navigate = useNavigate(); // Allows programmatic navigation

  // --- LOGIC: Logout handler ---
  const handleLogout = () => {
    auth?.logout(); // Calls the logout function in AuthContext to clear token/state
    navigate('/login'); // Redirect user to login page after logout
  };

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          
          {/* LEFT SIDE: Logo & Browse Link */}
          <div className="flex items-center">
            <Link to="/" className="flex flex-col items-start group">
              <span className="text-3xl font-black text-cyan-600 tracking-[0.15em] leading-none group-hover:text-cyan-700 transition-colors">
                PASARIN
              </span>
              <span className="text-[0.53rem] font-bold text-gray-400 uppercase tracking-normal -mt-1 ml-[2px] group-hover:text-cyan-500 transition-colors whitespace-nowrap">
                Pasti Ada, Ramah Kantong, Instan
              </span>
            </Link>
            <Link to="/" className="ml-8 text-sm font-medium text-gray-700 hover:text-cyan-600 transition-colors self-center">
              Browse Products
            </Link>
          </div>

          {/* RIGHT SIDE: Account Links */}
          <div className="flex items-center space-x-6">
            {auth?.user ? ( // If a user is logged in
              <>
                {!auth.isSeller && ( // Logic: Show customer links only if not a seller
                  <>
                    <Link to="/cart" className="text-gray-600 hover:text-cyan-600 font-medium transition-colors">
                      My Cart
                    </Link>
                    <Link to="/orders" className="text-gray-600 hover:text-cyan-600 font-medium transition-colors">
                      My Orders
                    </Link>
                  </>
                )}

                {auth.isSeller && ( // Logic: Show seller links only for sellers
                  <>
                    <Link to="/seller/products/new" className="text-gray-600 hover:text-cyan-600 font-medium transition-colors">
                      + Add Product
                    </Link>
                    <Link to="/seller/inventory" className="text-gray-600 hover:text-cyan-600 font-medium transition-colors">
                      Inventory
                    </Link>
                    <Link to="/seller/dashboard" className="px-3 py-2 rounded-md text-sm font-bold bg-cyan-50 text-cyan-700 hover:bg-cyan-100 transition-colors">
                      Seller Dashboard
                    </Link>
                  </>
                )}

                {/* User info + logout button */}
                <div className="border-l-2 border-gray-200 pl-6 ml-2 flex items-center space-x-4">
                  <div className="text-right hidden md:block">
                    <p className="text-xs text-gray-500 uppercase font-bold">Signed in as</p>
                    <p className="text-sm font-medium text-gray-900">{auth.user.email}</p> {/* Logic: Display current user's email */}
                  </div>
                  <button
                    onClick={handleLogout} // Logic: Call logout on click
                    className="text-sm text-red-600 hover:text-red-800 font-bold hover:underline"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : ( // If no user is logged in
              <>
                <Link to="/login" className="text-gray-600 hover:text-cyan-600 font-medium transition-colors">
                  Sign In
                </Link>
                <Link 
                  to="/register" 
                  className="bg-cyan-600 text-white px-5 py-2 rounded-full font-medium shadow-md hover:bg-cyan-700 hover:shadow-lg transition-all transform hover:-translate-y-0.5"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

// 1. useContext(AuthContext): Accesses authentication state and helper functions like logout.
// 2. useNavigate(): Allows redirecting the user programmatically (used after logout).
// 3. Conditional rendering: auth?.user ? ... : ... 
//    - If user exists, show account links (customer vs seller) and email.
//    - If no user, show Sign In and Register links.
// 4. auth.isSeller: Determines whether to show seller-specific links or customer links.
// 5. handleLogout(): Clears user session and redirects to /login.
// 6. Display logic: {auth.user.email} dynamically shows logged-in user's email.
