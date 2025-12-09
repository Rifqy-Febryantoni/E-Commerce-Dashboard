import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from 'src/auth/guards/roles.guard';
import { AddItemDto } from './dto/add-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard) // Require JWT authentication and role checking
@Roles('customer') // Only users with role "customer" can access these routes
export class CartController {
  constructor(private cartService: CartService) {}

  // Helper to extract user ID from the JWT payload
  private getUserId(req: any): string {
    return req.user.userId;
  }

  // Get the user's cart
  @Get()
  async getCart(@Req() req) {
    // Extract user ID from the request (usually decoded from JWT)
    const userId = this.getUserId(req);

    // Call the service to retrieve all cart items belonging to this user
    return this.cartService.getCart(userId);
  }

  // Add an item to the cart
  @Post('add')
  async addItem(@Req() req, @Body() addItemDto: AddItemDto) {
    // Get the ID of the currently authenticated user
    const userId = this.getUserId(req);

    // Add a new product into the user's cart using productId and quantity
    return this.cartService.addItemToCart(
      userId,
      addItemDto.productId,
      addItemDto.quantity,
    );
  }

  // Update the quantity of an existing cart item
  @Patch('item/:id')
  async updateItem(
    @Req() req,
    @Param('id') itemId: string, // ID of the cart item to update
    @Body() updateCartItemDto: UpdateCartItemDto, // Contains the new quantity
  ) {
    // Identify which user is performing the update
    const userId = this.getUserId(req);

    // Call the service to update the quantity for the given cart item
    return this.cartService.updateItemQuantity(
      userId,
      itemId,
      updateCartItemDto.quantity,
    );
  }

  // Remove an item from the cart
  @Delete('item/:id')
  async removeItem(@Req() req, @Param('id') itemId: string) {
    // Determine the user making the request
    const userId = this.getUserId(req);

    // Remove the specified item from the user's cart
    return this.cartService.removeItemFromCart(userId, itemId);
  }
}
