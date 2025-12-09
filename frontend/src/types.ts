export interface ProductImage {
  id: string; // Unique identifier for each image
  path: string; // File path of the uploaded image, used to display it in the frontend
}

export interface Product {
  id: string; // Unique identifier for the product
  name: string; // Product name
  description: string; // Product description/details
  price: number; // Current price of the product
  stockQuantity: number; // How many units are available
  category: string; // Product category, used for filtering
  sku: string; // Unique stock keeping unit for tracking
  images: ProductImage[]; // Array of images associated with this product
}

export interface DashboardData {
  totalRevenue: number; // Total revenue from all shipped/delivered orders
  totalOrders: number; // Total number of orders
  lowStockItems: Product[]; // Products that have stock < 10, for alerts
  topSellingProducts: { name: string; totalSold: number }[]; 
  // Top selling products with their sold quantity

  orderStatusBreakdown: { status: string; count: number }[];
  // Shows how many orders are pending, shipped, delivered, etc.

  dailySales: { date: string; revenue: number }[];
  // Revenue grouped by date for trend charts, typically last 7 days
}
