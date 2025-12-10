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
import { User } from 'src/users/user.entity';

@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class CartController {
  constructor(private cartService: CartService) {}

  private getUserId(req: any): string {
    return req.user.userId;
  }

  @Get()
  async getCart(@Req() req) {
    const userId = this.getUserId(req);
    return this.cartService.getCart(userId);
  }

  // --- FIX IS HERE ---
  @Post('add')
  async addItem(@Req() req, @Body() addItemDto: AddItemDto) {
    const userId = this.getUserId(req);
    
    // We construct a partial User object because the Service expects a User entity
    // This aligns with: async addItemToCart(user: User, addItemDto: AddItemDto)
    const user = { id: userId } as User; 

    return this.cartService.addItemToCart(user, addItemDto);
  }
  // -------------------

  @Patch('item/:id')
  async updateItem(
    @Req() req,
    @Param('id') itemId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ) {
    const userId = this.getUserId(req);
    return this.cartService.updateItemQuantity(
      userId,
      itemId,
      updateCartItemDto.quantity,
    );
  }

  @Delete('item/:id')
  async removeItem(@Req() req, @Param('id') itemId: string) {
    const userId = this.getUserId(req);
    return this.cartService.removeItemFromCart(userId, itemId);
  }
}
