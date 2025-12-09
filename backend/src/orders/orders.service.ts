import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { CartService } from 'src/cart/cart.service';
import { UsersService } from 'src/users/users.service';
import { MailerService } from '@nestjs-modules/mailer'; // Mail service for sending emails
import { User } from 'src/users/user.entity';
import { GetOrdersFilterDto } from './dto/get-orders-filter.dto';
import { Product } from 'src/products/product.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>, // Repository to perform CRUD on orders
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>, // Repository for order items
    @InjectRepository(Product)
    private productRepository: Repository<Product>, // Needed to check and update product stock
    private cartService: CartService, // Access user's cart
    private usersService: UsersService, // Access user info
    private mailerService: MailerService, // Send emails to customers and sellers
  ) {}

  // Create a new order for a user
  async createOrder(userId: string, shippingAddress: string): Promise<Order> {
    // Find the user placing the order
    const user = await this.usersService.findOneById(userId);
    if (!user) {
      throw new NotFoundException('User not found'); // Error if user doesn't exist
    }

    // Retrieve the user's cart with items and total price
    const cart = await this.cartService.getCart(userId);
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty'); // Cannot create order if cart is empty
    }

    // Prepare order items array
    const orderItems: OrderItem[] = [];

    for (const item of cart.items) {
      const product = item.product; // Product from cart item

      // Check if requested quantity is available
      if (product.stockQuantity < item.quantity) {
        throw new BadRequestException(`Not enough stock for ${product.name}`);
      }

      // Deduct stock
      product.stockQuantity -= item.quantity;
      await this.productRepository.save(product); // Save the updated stock

      // Create OrderItem object for this cart item
      const orderItem = this.orderItemRepository.create({
        product: product,
        price: product.price,
        quantity: item.quantity,
      });
      orderItems.push(orderItem); // Add to the orderItems array
    }

    // Create the Order entity
    const newOrder = this.orderRepository.create({
      user, // link to user
      shippingAddress, // from DTO
      totalPrice: cart.total, // total from cart
      items: orderItems, // attach items
      status: 'pending', // initial status
    });

    const savedOrder = await this.orderRepository.save(newOrder); // Save to DB

    // Clear the user's cart
    await this.cartService.clearCart(userId);

    // Send confirmation email to the customer
    await this.sendOrderConfirmationEmail(user, savedOrder);

    // Notify seller/admin about the new order
    const sellerEmail = process.env.MAIL_USER;
    await this.mailerService.sendMail({
      to: sellerEmail,
      subject: `📢 New Order Received #${savedOrder.id}`,
      html: `<p>You have a new order for Rp ${savedOrder.totalPrice}</p>`,
    });

    // Check for low stock items in the order and send alerts
    for (const item of savedOrder.items) {
      if (item.product.stockQuantity < 10) {
        await this.mailerService.sendMail({
          to: sellerEmail,
          subject: `⚠️ Low Stock Alert: ${item.product.name}`,
          html: `<p>Product <strong>${item.product.name}</strong> has only ${item.product.stockQuantity} units left!</p>`,
        });
      }
    }

    return savedOrder; // Return the saved order
  }

  // Get order history for a customer with optional filters and pagination
  async getOrderHistory(
    userId: string,
    filterDto: GetOrdersFilterDto,
  ): Promise<{ data: Order[]; total: number }> {
    const { status, startDate, endDate, page = 1, limit = 10 } = filterDto;

    // Build the query for orders
    const query = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items') // Include order items
      .leftJoinAndSelect('items.product', 'product') // Include product info
      .leftJoinAndSelect('product.images', 'productImages') // Include product images
      .where('order.user.id = :userId', { userId }) // Filter by this user
      .orderBy('order.createdAt', 'DESC'); // Most recent first

    if (status) {
      query.andWhere('order.status = :status', { status }); // Optional filter by status
    }

    if (startDate) {
      query.andWhere('order.createdAt >= :startDate', { startDate }); // Optional start date
    }

    if (endDate) {
      query.andWhere('order.createdAt <= :endDate', { endDate }); // Optional end date
    }

    const skip = (page - 1) * limit; // Pagination offset
    query.skip(skip).take(limit); // Limit number of results

    const [data, total] = await query.getManyAndCount(); // Execute query and get total count
    return { data, total }; // Return orders + total count
  }

  // Get all orders (for sellers/admins)
  async getAllOrders(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: ['user', 'items', 'items.product'], // Include related info
      order: { createdAt: 'DESC' }, // Most recent first
    });
  }

  // Update the status of an order (for sellers)
  async updateOrderStatus(orderId: string, status: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['user'], // Include user for email notification
    });

    if (!order) {
      throw new NotFoundException('Order not found'); // Cannot update nonexistent order
    }

    // Prevent changing order if it's already cancelled or delivered
    if (order.status === 'cancelled' || order.status === 'delivered') {
      throw new BadRequestException(
        `Cannot update an order that is already ${order.status}.`,
      );
    }

    order.status = status; // Set new status
    const updatedOrder = await this.orderRepository.save(order); // Save changes

    // Notify customer of status update
    await this.sendStatusUpdateEmail(updatedOrder.user, updatedOrder);

    return updatedOrder; // Return updated order
  }

  // Customer cancels their order
  async cancelOrder(userId: string, orderId: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, user: { id: userId } }, // Ensure ownership
      relations: ['items', 'items.product'], // Load items to restore stock
    });

    if (!order) {
      throw new NotFoundException('Order not found'); // Error if order does not exist
    }

    // Only pending orders can be cancelled
    if (order.status !== 'pending') {
      throw new BadRequestException(
        'Cannot cancel order that is already processed',
      );
    }

    order.status = 'cancelled'; // Update status
    const savedOrder = await this.orderRepository.save(order); // Save changes

    // Restore stock for each product in the order
    for (const item of order.items) {
      if (item.product) {
        item.product.stockQuantity += item.quantity; // Re-add quantity back to stock
        await this.productRepository.save(item.product);
      }
    }

    return savedOrder; // Return cancelled order
  }

  // Private helper: send email when order status changes
  private async sendStatusUpdateEmail(user: User, order: Order) {
    try {
      await this.mailerService.sendMail({
        to: user.email, // Customer email
        subject: `Your Order Status Has Been Updated (#${order.id})`,
        html: `
          <h1>Order Update</h1>
          <p>Your order status is now: <strong>${order.status}</strong>.</p>
        `,
      });
    } catch (error) {
      console.error('Failed to send status email:', error); // Log errors
    }
  }

  // Private helper: send confirmation email for a new order
  private async sendOrderConfirmationEmail(user: User, order: Order) {
    try {
      await this.mailerService.sendMail({
        to: user.email, // Customer email
        subject: `Order Confirmation #${order.id}`,
        html: `
          <h1>Thank you for your order!</h1>
          <p>Your order (ID: ${order.id}) has been placed.</p>
          <p>Total: Rp ${order.totalPrice}</p>
          <p>Shipping to: ${order.shippingAddress}</p>
        `,
      });
    } catch (error) {
      console.error('Failed to send confirmation email:', error); // Log errors
    }
  }
}
