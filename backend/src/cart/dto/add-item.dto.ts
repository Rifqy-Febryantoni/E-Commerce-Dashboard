import { IsNotEmpty, IsNumber, IsUUID, Min } from 'class-validator';

export class AddItemDto {
  @IsNotEmpty()
  @IsUUID()
  productId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  quantity: number;
}
