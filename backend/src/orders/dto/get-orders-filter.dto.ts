import { IsOptional, IsString, IsDateString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class GetOrdersFilterDto {
  @IsOptional()
  @IsString()
  // Optional filter by order status (e.g., 'pending', 'shipped', etc.)
  status?: string;

  @IsOptional()
  @IsDateString()
  // Optional filter: only include orders created on or after this date
  startDate?: string;

  @IsOptional()
  @IsDateString()
  // Optional filter: only include orders created on or before this date
  endDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  // Optional pagination: page number (1-based)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  // Optional pagination: number of orders per page
  // limits how many the filter would show
  limit?: number;
}
