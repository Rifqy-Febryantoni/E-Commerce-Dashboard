import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from './cart.entity';
import { CartItem } from './cart-item.entity';
import { ProductsService } from 'src/products/products.service';
import { UsersService } from 'src/users/users.service';
import { AddItemDto } from './dto/add-item.dto'; // Ensure this is imported too
import { User } from 'src/users/user.entity'; // <--- ADD THIS IMPORT

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>, // Access Cart table

    @InjectRepository(CartItem)
    private cartItemRepository: Repository<CartItem>, // Access CartItem table

    private productsService: ProductsService, // To check product details
    private usersService: UsersService, // To check user existence
  ) {}

  // Get a user's cart, or create one if it doesn't exist
  async getOrCreateCart(userId: string): Promise<Cart> {
    const user = await this.usersService.findOneById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Load cart with its items and products
    let cart = await this.cartRepository.findOne({
      where: { user: { id: userId } },
      relations: ['items', 'items.product'],
    });

    // If user has no cart, create a new one
    if (!cart) {
      cart = this.cartRepository.create({ user, items: [] });
      await this.cartRepository.save(cart);
    }

    return cart;
  }

  // Get a user's cart along with total price
  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    // Calculate total price
    const total = cart.items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );

    return { ...cart, total };
  }

  // Add a product to the cart (or increase quantity if it already exists)
  async addItemToCart(user: User, addItemDto: AddItemDto): Promise<Cart> {
    const { productId, quantity } = addItemDto;
    const product = await this.productsService.findOne(productId); // Ensure you have this method
    if (!product) throw new NotFoundException('Product not found');

    // --- ADD THIS CHECK ---
    if (product.stockQuantity < quantity) {
      throw new BadRequestException(
        `Not enough stock. Available: ${product.stockQuantity}`,
      );
    }
    // ----------------------

    let cart = await this.cartRepository.findOne({
      where: { user: { id: user.id } },
      relations: ['items', 'items.product'],
    });

    if (!cart) {
      cart = this.cartRepository.create({ user, items: [] });
      await this.cartRepository.save(cart);
    }

    const existingItem = cart.items.find(
      (item) => item.product.id === productId,
    );

    if (existingItem) {
      // --- ALSO CHECK STOCK FOR UPDATE ---
      if (product.stockQuantity < existingItem.quantity + quantity) {
        throw new BadRequestException(
          `Not enough stock. Available: ${product.stockQuantity}`,
        );
      }
      existingItem.quantity += quantity;
      // -----------------------------------
      await this.cartItemRepository.save(existingItem);
    } else {
      const newItem = this.cartItemRepository.create({
        cart,
        product,
        quantity,
      });
      await this.cartItemRepository.save(newItem);
    }

    return this.getCart(user.id);
  }

  // Update the quantity of a specific item in the cart
  async updateItemQuantity(
    userId: string,
    cartItemId: string,
    quantity: number,
  ) {
    const cart = await this.getOrCreateCart(userId);

    const cartItem = await this.cartItemRepository.findOne({
      where: { id: cartItemId, cart: { id: cart.id } },
      relations: ['product'], // Load product to check stock
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    // Prevent quantity higher than available stock
    if (cartItem.product && quantity > cartItem.product.stockQuantity) {
      throw new BadRequestException(
        `Only ${cartItem.product.stockQuantity} items in stock`,
      );
    }

    cartItem.quantity = quantity;
    await this.cartItemRepository.save(cartItem);

    return this.getCart(userId);
  }

  // Remove a specific item from the cart
  async removeItemFromCart(userId: string, cartItemId: string) {
    const cart = await this.getOrCreateCart(userId);

    const cartItem = await this.cartItemRepository.findOne({
      where: { id: cartItemId, cart: { id: cart.id } }, // Ensure item belongs to the user
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    await this.cartItemRepository.remove(cartItem);
    return this.getCart(userId);
  }

  // Remove all items from the cart
  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    if (!cart.items || cart.items.length === 0) {
      return; // Nothing to delete
    }

    // Collect all item IDs
    const itemIds = cart.items.map((item) => item.id);

    // Delete all items at once
    await this.cartItemRepository.delete(itemIds);
  }
}
