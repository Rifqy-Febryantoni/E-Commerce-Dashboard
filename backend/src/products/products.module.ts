import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './product.entity';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthModule } from 'src/auth/auth.module';
import { ProductImage } from './product-image.entity';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    // Register Product and ProductImage entities with TypeORM
    TypeOrmModule.forFeature([Product, ProductImage]),

    // Import AuthModule to use guards in the controller
    AuthModule,

    // Configure Multer for file uploads (async so we can use ConfigService)
    MulterModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        storage: diskStorage({
          // Set upload directory from config or default to ./uploads
          destination: configService.get<string>('UPLOAD_DIR') || './uploads',

          // Rename uploaded files to a random 32-character hex string + original extension
          filename: (req, file, cb) => {
            const randomName = Array(32)
              .fill(null)
              .map(() => Math.round(Math.random() * 16).toString(16))
              .join('');
            return cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),

        // Only allow image files (jpg, jpeg, png, gif)
        fileFilter: (req, file, cb) => {
          if (!file.mimetype.match(/\/(jpg|jpeg|png|gif)$/)) {
            return cb(new Error('Only image files are allowed!'), false);
          }
          cb(null, true);
        },
      }),
      inject: [ConfigService],
    }),
  ],

  // Register controller and service
  controllers: [ProductsController],
  providers: [ProductsService],

  // Export ProductsService to use in other modules (e.g., OrdersModule, DashboardModule)
  exports: [ProductsService],
})
export class ProductsModule {}
