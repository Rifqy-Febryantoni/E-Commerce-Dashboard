import { IsNotEmpty, IsString } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;
  // The name of the product.
  // Must be a non-empty string.
  // Used to display and identify the product in listings and searches.

  @IsString()
  @IsNotEmpty()
  description: string;
  // The product description.
  // Provides detailed information about the product.
  // Required for users to understand what the product is.

  @IsString()
  @IsNotEmpty()
  price: string;
  // The product price as a string (to allow form submission via JSON or form-data).
  // Will be converted to a number later before saving in the database.
  // Required for calculating totals in cart and orders.

  @IsString()
  @IsNotEmpty()
  stockQuantity: string;
  // The quantity of product in stock as a string.
  // Will be converted to a number before saving.
  // Ensures stock is tracked and prevents overselling.

  @IsString()
  @IsNotEmpty()
  category: string;
  // The product category.
  // Helps filter and organize products in listings.
  // Required so products can be grouped logically for users.
}
