import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  BeforeInsert,
  OneToMany,
} from 'typeorm';
import { ProductImage } from './product-image.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;
  // Unique identifier for the product. UUID ensures it's globally unique and not guessable.

  @Column()
  name: string;
  // Name of the product. Required for display/search purposes.

  @Column()
  description: string;
  // Detailed description of the product. Shown on product pages.

  @Column('decimal')
  price: number;
  // Price of the product. Stored as decimal to handle currency precisely.

  @Column('int')
  stockQuantity: number;
  // Number of items available in stock. Used to check availability and prevent overselling.

  @Column({ nullable: true })
  category: string;
  // Optional category for organizing products (e.g., electronics, clothing). Can be null if not assigned.

  @Column({ nullable: true })
  imagePath: string;
  // Optional single main image path. We store path instead of the file itself for efficiency.
  // Used when a product has a primary image outside of the images array.

  @Column({ unique: true })
  sku: string;
  // Stock Keeping Unit. Unique identifier used for inventory tracking. Automatically generated before insert.

  @BeforeInsert()
  generateSKU() {
    // Automatically generates a SKU when a product is created
    // Combines the last 6 digits of timestamp + 4 random digits
    // Example: SKU-123456-5678
    const random = Math.floor(1000 + Math.random() * 9000);
    const timestamp = Date.now().toString().slice(-6);
    this.sku = `SKU-${timestamp}-${random}`;
  }

  @OneToMany(() => ProductImage, (image) => image.product, {
    cascade: true, // Automatically save/delete associated images when saving/deleting product
    eager: true, // Automatically load images whenever we fetch a product
  })
  images: ProductImage[];
  // Array of associated ProductImage entities. Each product can have multiple images for galleries or slideshows.
}
