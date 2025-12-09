import {
  Controller,
  Post,
  Get,
  UseGuards,
  Req,
  Body,
  Patch,
  Param,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from 'src/auth/guards/roles.guard';
import { OrdersService } from './orders.service';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { GetOrdersFilterDto } from './dto/get-orders-filter.dto';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard) // All routes require JWT + Role checking
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  // Helper: extract userId from decoded JWT payload
  private getUserId(req: any): string {
    return req.user.userId;
  }

  // CUSTOMER ENDPOINTS

  // CUSTOMER: Checkout and create a new order
  @Post('checkout')
  @Roles('customer') // Only customers can checkout
  async checkout(@Req() req, @Body() checkoutDto: CheckoutDto) {
    const userId = this.getUserId(req); // Get current logged-in user
    return this.ordersService.createOrder(
      userId,
      checkoutDto.shippingAddress, // Address from DTO
    );
  }

  // CUSTOMER: Get order history (with optional filters: status, date range)
  @Get('history')
  @Roles('customer')
  async getOrderHistory(
    @Req() req,
    @Query() filterDto: GetOrdersFilterDto, // Query: status, startDate, endDate, etc.
  ) {
    const userId = this.getUserId(req);
    return this.ordersService.getOrderHistory(userId, filterDto);
  }

  // SELLER ENDPOINTS

  // SELLER: View all orders in the system
  @Get()
  @Roles('seller') // Only sellers can access
  async getAllOrders() {
    return this.ordersService.getAllOrders();
  }

  // SELLER: Update order status (pending → paid → shipped → delivered)
  @Patch(':id/status')
  @Roles('seller')
  async updateOrderStatus(
    @Param('id') orderId: string, // Order ID from URL param
    @Body() updateOrderStatusDto: UpdateOrderStatusDto, // Contains new status
  ) {
    return this.ordersService.updateOrderStatus(
      orderId,
      updateOrderStatusDto.status,
    );
  }

  // CUSTOMER: Cancel an order (only if it belongs to them)
  @Patch(':id/cancel')
  @Roles('customer')
  async cancelOrder(@Req() req, @Param('id') orderId: string) {
    const userId = this.getUserId(req); // Validate ownership
    return this.ordersService.cancelOrder(userId, orderId);
  }
}
