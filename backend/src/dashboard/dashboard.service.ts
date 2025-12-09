// src/dashboard/dashboard.service.ts

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from 'src/orders/order.entity';
import { OrderItem } from 'src/orders/order-item.entity';
import { Product } from 'src/products/product.entity';
import { Repository } from 'typeorm';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>, // Access orders table

    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>, // Access order_items table

    @InjectRepository(Product)
    private productRepository: Repository<Product>, // Access products table
  ) {}

  async getDashboardAnalytics() {
    // --------------------------------------------
    // 1. TOTAL REVENUE
    // Only count orders that are "shipped" or "delivered" (meaning seller actually got paid)
    // SUM(order.totalPrice) → total income generated from successful orders
    // --------------------------------------------
    const { totalRevenue } = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.totalPrice)', 'totalRevenue')
      .where('order.status IN (:...statuses)', {
        statuses: ['shipped', 'delivered'],
      })
      .getRawOne();

    // --------------------------------------------
    // 2. TOTAL ORDERS
    // Simply count all orders stored in the database
    // --------------------------------------------
    const totalOrders = await this.orderRepository.count();

    // --------------------------------------------
    // 3. LOW STOCK PRODUCTS
    // Show products where stock < 10 (as required in assignment)
    // Helps seller monitor items that are nearly sold out
    // --------------------------------------------
    const lowStockItems = await this.productRepository
      .createQueryBuilder('product')
      .where('product.stockQuantity < :stock', { stock: 10 })
      .orderBy('product.stockQuantity', 'ASC') // Sort from lowest to highest stock
      .getMany();

    // --------------------------------------------
    // 4. TOP SELLING PRODUCTS
    // Count the total quantity sold for each product
    // SUM(orderItem.quantity) → total units sold
    // Return top 5 best-selling items
    // --------------------------------------------
    const topSellingProducts = await this.orderItemRepository
      .createQueryBuilder('orderItem')
      .leftJoinAndSelect('orderItem.product', 'product') // Join product table
      .select('product.name', 'name')
      .addSelect('SUM(orderItem.quantity)', 'totalSold')
      .groupBy('product.id') // Group by product
      .orderBy('totalSold', 'DESC') // Highest sales first
      .limit(5)
      .getRawMany();

    // --------------------------------------------
    // 5. ORDER STATUS BREAKDOWN
    // Count how many orders are in each status:
    // e.g. pending, paid, shipped, delivered, cancelled
    // --------------------------------------------
    const orderStatusBreakdown = await this.orderRepository
      .createQueryBuilder('order')
      .select('order.status', 'status')
      .addSelect('COUNT(order.id)', 'count')
      .groupBy('order.status')
      .getRawMany();

    // --------------------------------------------
    // 6. DAILY SALES (last 7 days)
    // Group revenue by day
    // strftime('%Y-%m-%d', order.createdAt) → convert date+time into date only
    // Shows daily revenue trend for charts in dashboard
    // --------------------------------------------
    const dailySales = await this.orderRepository
      .createQueryBuilder('order')
      .select("strftime('%Y-%m-%d', order.createdAt) as date") // Extract date only
      .addSelect('SUM(order.totalPrice)', 'revenue') // Total revenue per day
      .where('order.status IN (:...statuses)', {
        statuses: ['shipped', 'delivered'],
      })
      .groupBy('date')
      .orderBy('date', 'ASC')
      .limit(7)
      .getRawMany();

    // --------------------------------------------
    // Return all analytics for the dashboard
    // Convert totalRevenue to number (may be null → default 0)
    // --------------------------------------------
    return {
      totalRevenue: parseFloat(totalRevenue) || 0,
      totalOrders,
      lowStockItems,
      topSellingProducts,
      orderStatusBreakdown,
      dailySales,
    };
  }
}
