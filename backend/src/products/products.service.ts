import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { ProductImage } from './product-image.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { GetProductsFilterDto } from './dto/get-products-filter.dto';
import * as fs from 'fs';
import { promisify } from 'util';

const unlinkAsync = promisify(fs.unlink); // Convert fs.unlink to promise-based to use async/await

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>, // Repository to query Product entity
    @InjectRepository(ProductImage)
    private productImageRepository: Repository<ProductImage>, // Repository to manage Product images
  ) {}

  // Create a new product with its images
  async create(
    createProductDto: CreateProductDto,
    imagePaths: string[],
  ): Promise<Product> {
    // Map each image path to a ProductImage entity
    const images = imagePaths.map((path) =>
      this.productImageRepository.create({ path }),
    );

    // Create a new Product entity with DTO data, converted price/stock, and associated images
    const newProduct = this.productsRepository.create({
      ...createProductDto,
      price: parseFloat(createProductDto.price),
      stockQuantity: parseInt(createProductDto.stockQuantity, 10),
      images: images,
    });

    // Save the product along with its images
    return this.productsRepository.save(newProduct);
  }

  // Find products with optional filters, sorting, and pagination
  async findAll(
    filterDto: GetProductsFilterDto,
  ): Promise<{ data: Product[]; total: number }> {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort,
      order,
      page = 1,
      limit = 10,
    } = filterDto;

    const query = this.productsRepository.createQueryBuilder('product');

    query.leftJoinAndSelect('product.images', 'images'); // Include images for each product

    // Search by name or description
    if (search) {
      query.andWhere(
        '(product.name LIKE :search OR product.description LIKE :search)',
        {
          search: `%${search}%`,
        },
      );
    }

    // Filter by category
    if (category) {
      query.andWhere('product.category = :category', { category });
    }

    // Filter by price range
    if (minPrice) query.andWhere('product.price >= :minPrice', { minPrice });
    if (maxPrice) query.andWhere('product.price <= :maxPrice', { maxPrice });

    // Sorting logic
    if (sort === 'newest') query.orderBy('product.id', 'DESC');
    else if (sort === 'price') query.orderBy('product.price', order || 'ASC');
    else query.orderBy('product.name', order || 'ASC');

    // Pagination: skip previous pages and take 'limit' items
    const skip = (page - 1) * limit;
    query.skip(skip).take(limit);

    // Execute query and get data + total count for pagination
    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  // Find a single product by ID
  async findOneById(id: string): Promise<Product | null> {
    return this.productsRepository.findOne({ where: { id } });
  }

  async findOne(id: string): Promise<Product> {
    // ✅ FIX: Use 'productsRepository' (plural) to match constructor
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['images'],
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // Update a product's details and optionally add new images
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    imagePaths: string[] = [], // New images uploaded
  ): Promise<Product> {
    const product = await this.findOneById(id);
    if (!product) throw new NotFoundException('Product not found');

    // Merge new DTO values into existing product
    Object.assign(product, updateProductDto);

    // Save any new images if provided
    if (imagePaths.length > 0) {
      const newImages = imagePaths.map((path) =>
        this.productImageRepository.create({ path, product }),
      );
      await this.productImageRepository.save(newImages);
    }

    await this.productsRepository.save(product); // Save updated product info

    // Return updated product with images
    const updatedProduct = await this.findOneById(id);
    if (!updatedProduct) throw new NotFoundException('Product not found');

    return updatedProduct;
  }

  // Delete a product and all its associated images
  async delete(id: string): Promise<void> {
    const product = await this.productsRepository.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');

    // Save paths to delete files after removing DB entries
    const paths = product.images.map((image) => image.path);

    // Remove product from database (cascades to ProductImage)
    await this.productsRepository.remove(product);

    // Delete image files from disk
    for (const path of paths) {
      try {
        await unlinkAsync(path);
      } catch (error) {
        console.error(`Failed to delete image file: ${path}`, error);
      }
    }
  }

  // Delete a single product image by its ID
  async deleteImage(imageId: string): Promise<void> {
    const image = await this.productImageRepository.findOne({
      where: { id: imageId },
    });
    if (!image) throw new NotFoundException('Image not found');

    // Delete file from disk
    try {
      await unlinkAsync(image.path);
    } catch (error) {
      console.error('Error deleting file:', error);
    }

    // Remove image record from database
    await this.productImageRepository.remove(image);
  }
}
