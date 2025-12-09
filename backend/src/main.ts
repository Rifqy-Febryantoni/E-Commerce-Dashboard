import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express'; // Allows serving static files
import { join } from 'path';

async function bootstrap() {
  // Explicitly create a NestExpressApplication to support Express-specific features
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors();
  // Enables Cross-Origin Resource Sharing
  // Necessary for frontend apps on a different domain/port to access this API

  // Serve static files (images, uploads, etc.)
  // This allows uploaded files in 'uploads/' to be accessed publicly via URL
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    // e.g., accessing an image at http://localhost:3000/uploads/image.jpg
  });

  // Global validation pipe ensures all incoming requests are validated automatically
  // 'transform: true' converts payloads to DTO instances
  // 'whitelist: true' strips properties that are not in the DTO
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  // Start the server on port 3000
  await app.listen(3000);
}
bootstrap();
