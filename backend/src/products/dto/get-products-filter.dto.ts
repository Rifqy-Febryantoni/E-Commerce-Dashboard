import { IsOptional, IsString, IsInt, Min, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class GetProductsFilterDto {
  @IsOptional()
  @IsString()
  search?: string;
  // Optional text search for products.
  // Can match against product name or description.
  // Allows users to find products using keywords.

  @IsOptional()
  @IsString()
  category?: string;
  // Optional category filter.
  // Only returns products in the given category.

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minPrice?: number;
  // Optional minimum price filter.
  // Ensures only products with price >= minPrice are returned.

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  maxPrice?: number;
  // Optional maximum price filter.
  // Ensures only products with price <= maxPrice are returned.

  @IsOptional()
  @IsIn(['price', 'newest', 'name'])
  sort?: 'price' | 'newest' | 'name';
  // Optional sorting criteria.
  // 'price' sorts by price, 'newest' sorts by newest products, 'name' sorts alphabetically.

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC';
  // Optional sorting order.
  // ASC for ascending, DESC for descending.
  // Used in combination with `sort`.

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
  // Optional pagination page number.
  // Default usually 1.
  // Works with `limit` to paginate results.

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
  // Optional number of items per page.
  // Helps prevent returning all products at once.
  // Works with `page` for pagination.
}
