import { IsInt, IsNotEmpty, IsUUID, Min } from 'class-validator';

export class AddItemDto {
  // The product ID must be a valid UUID format
  @IsUUID()
  // Product ID cannot be empty
  @IsNotEmpty()
  productId: string;

  // Quantity must be an integer number
  @IsInt()
  // Minimum quantity is 1 (cannot add zero or negative amount)
  @Min(1)
  quantity: number;
}
