import { IsNotEmpty, IsString } from 'class-validator';

export class CheckoutDto {
  @IsString()
  // Ensure the shipping address is a string
  @IsNotEmpty()
  // Ensure the shipping address is provided (cannot be empty)
  // The shipping address provided by the customer during checkout.
  shippingAddress: string;
}
