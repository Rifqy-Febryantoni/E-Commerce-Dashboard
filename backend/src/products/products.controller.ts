import {
  Controller,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  Get,
  Query,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from 'src/auth/guards/roles.guard';
import { GetProductsFilterDto } from './dto/get-products-filter.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // 1. Search/Filter (Keep this first)
  @Get()
  findAll(@Query() filterDto: GetProductsFilterDto) {
    return this.productsService.findAll(filterDto);
  }

  // 2. ADD THIS: Get One By ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  // --- CREATE NEW PRODUCT ---
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard) // Only authenticated users with valid JWT
  @Roles('seller') // Only sellers can create products
  @UseInterceptors(FilesInterceptor('images', 5)) // Handles multiple image uploads (max 5)
  async create(
    @UploadedFiles() files: Array<Express.Multer.File>, // Uploaded images from frontend
    @Body() createProductDto: CreateProductDto, // Product info like name, price, description
  ) {
    // Validate that at least one image is provided
    if (!files || files.length === 0) {
      throw new Error('At least one image file is required');
    }

    // Extract file paths to save in database
    const imagePaths = files.map((file) => file.path);

    // Call service to create the product and save images
    return this.productsService.create(createProductDto, imagePaths);
  }

  // --- UPDATE PRODUCT INFO ---
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard) // Only authenticated sellers
  @Roles('seller')
  @UseInterceptors(FilesInterceptor('images', 5)) // Allows updating or adding images
  async update(
    @Param('id') id: string, // Product ID to update
    @Body() updateProductDto: UpdateProductDto, // Updated product fields
    @UploadedFiles() files: Array<Express.Multer.File>, // Optional new images
  ) {
    // Map new images to file paths if provided
    const imagePaths = files ? files.map((file) => file.path) : [];

    // Call service to update product info and add new images
    return this.productsService.update(id, updateProductDto, imagePaths);
  }

  // --- DELETE SPECIFIC IMAGE FROM PRODUCT ---
  @Delete('images/:imageId')
  @UseGuards(JwtAuthGuard, RolesGuard) // Only authenticated sellers
  @Roles('seller')
  async deleteImage(@Param('imageId') imageId: string) {
    // Calls service to remove the image file and database reference
    return this.productsService.deleteImage(imageId);
  }

  // --- DELETE ENTIRE PRODUCT ---
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard) // Only authenticated sellers
  @Roles('seller')
  @HttpCode(HttpStatus.NO_CONTENT) // Return 204 No Content on success
  async delete(@Param('id') id: string) {
    // Calls service to remove the product and all related images
    return this.productsService.delete(id);
  }
}
