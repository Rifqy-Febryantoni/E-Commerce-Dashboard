import { IsOptional, IsString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;
  // Optional: Product name can be updated.
  // If provided, must be a string. Not required on every update.

  @IsOptional()
  @IsString()
  description?: string;
  // Optional: Product description can be updated.
  // Helps sellers modify or improve product info.

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  price?: number;
  // Optional: Product price update.
  // Must be a number >= 0.01.
  // Uses Type() to ensure proper conversion if coming from JSON string.

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  stockQuantity?: number;
  // Optional: Product stock quantity update.
  // Must be >= 0 to prevent negative stock.
  // Allows inventory management without requiring all fields to be sent.
}
