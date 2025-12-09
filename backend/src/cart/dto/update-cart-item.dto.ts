import { IsInt, Min } from 'class-validator';

export class UpdateCartItemDto {
  // Quantity must be an integer number
  @IsInt()
  // Quantity cannot be less than 1 (no zero or negative quantity)
  @Min(1)
  quantity: number;
}
