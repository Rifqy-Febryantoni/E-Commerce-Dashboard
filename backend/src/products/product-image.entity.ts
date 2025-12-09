import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Product } from './product.entity';

@Entity('product_images')
export class ProductImage {
  @PrimaryGeneratedColumn('uuid')
  id: string;
  // Unique identifier for the image. UUID ensures it's globally unique.

  @Column()
  path: string;
  // Stores the file path of the uploaded image.
  // The actual image is stored on disk; the DB only keeps the reference path.

  @ManyToOne(() => Product, (product) => product.images, {
    onDelete: 'CASCADE', // If the parent product is deleted, this image will be automatically removed from the DB.
  })
  product: Product;
  // Each image is linked to one Product.
  // Many images can belong to a single product, enabling galleries or multiple views.
}
