import { IsIn, IsString } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsString()
  // Ensures that the status is a string value
  @IsIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])
  // Validates that the status is one of the allowed order statuses
  // Helps prevent invalid status updates from being sent to the API
  status: string;
}
