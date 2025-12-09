import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode'; // <-- Decodes JWT tokens to extract user info

// --- Define User type according to JWT payload ---
interface User {
  userId: string;
  email: string;
  role: 'customer' | 'seller';
  sub: string; // Standard JWT claim for unique user ID
}

// --- Context type defines what the consumer can access ---
interface AuthContextType {
  user: User | null;      // Currently logged-in user
  token: string | null;   // JWT token
  login: (token: string) => void; // Login function
  logout: () => void;     // Logout function
  isSeller: boolean;      // Helper boolean: true if user is a seller
}

// --- Create context ---
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // --- State: user info & JWT token ---
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token')); // Persist token in localStorage

  // --- Effect: runs whenever token changes ---
  useEffect(() => {
    if (token) {
      try {
        const decoded: User = jwtDecode(token); // Logic: decode token to get user info
        setUser(decoded); // Update user state
      } catch (error) {
        console.error("Invalid token", error);
        logout(); // Clear state if token is invalid
      }
    }
  }, [token]);

  // --- Login function ---
  const login = (newToken: string) => {
    localStorage.setItem('token', newToken); // Save token persistently
    setToken(newToken);                      // Update state
  };

  // --- Logout function ---
  const logout = () => {
    localStorage.removeItem('token'); // Remove token from storage
    setToken(null);                   // Clear token state
    setUser(null);                    // Clear user state
  };

  // --- Helper boolean ---
  const isSeller = user?.role === 'seller'; // Logic: simplifies checking if current user is a seller

  // --- Provide context values to children ---
  return (
    <AuthContext.Provider value={{ user, token, login, logout, isSeller }}>
      {children}
    </AuthContext.Provider>
  );
};

// 1. jwtDecode(token): Decodes JWT to extract user info (email, role, ID).
// 2. localStorage.getItem / setItem / removeItem: Persists user session across page reloads.
// 3. useEffect dependency [token]: Ensures that user state updates whenever token changes.
// 4. login(): Saves token to localStorage and updates state.
// 5. logout(): Clears token & user state, effectively logging out.
// 6. isSeller: Computed value to simplify conditional rendering in UI (e.g., Navbar links).
// 7. AuthContext.Provider: Makes user, token, login, logout, and isSeller available to any component that consumes the context.
