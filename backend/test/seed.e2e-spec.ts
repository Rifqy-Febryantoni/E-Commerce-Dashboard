import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { DataSource } from 'typeorm';
import { TasksService } from './../src/tasks/tasks.service';

const img1 = Buffer.from('fake-image-1');
const img2 = Buffer.from('fake-image-2');
const img3 = Buffer.from('fake-image-3');

describe('Database Seeder', () => {
  let app: INestApplication;
  let sellerToken: string;
  let buyerToken: string;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('Seeds DB with Users, Products, 7-Day History & Sends Report', async () => {
    console.log('🌱 Starting Advanced Seeder...');

    // --- 1. SETUP USERS ---
    const sellerCreds = {
      email: 'm.rifqyfebryantoni@gmail.com',
      password: 'password123',
    };
    const buyerCreds = {
      email: 'testrifqy@gmail.com',
      password: 'password123',
    };

    // Register Seller
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...sellerCreds, role: 'seller' })
      .catch(() => {});
    const sellerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(sellerCreds)
      .expect(200);
    sellerToken = sellerLogin.body.access_token;
    console.log('✅ Seller Created:', sellerCreds.email);

    // Register Buyer
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...buyerCreds, role: 'customer' })
      .catch(() => {});
    const buyerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(buyerCreds)
      .expect(200);
    buyerToken = buyerLogin.body.access_token;
    console.log('✅ Buyer Created:', buyerCreds.email);

    // --- 2. CREATE PRODUCTS ---
    const categories = ['Electronics', 'Furniture', 'Clothing', 'Food'];
    const productIds: string[] = [];

    for (let i = 1; i <= 10; i++) {
      const isLowStock = i % 3 === 0; // Every 3rd product is low stock (<10)
      const stock = isLowStock ? 5 : 50 + i;
      // Price between Rp 50.000 and Rp 1.500.000
      const price = i * 10000 + 50000;
      const category = categories[i % categories.length];

      const req = request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .set('Content-Type', 'multipart/form-data')
        .field('name', `Product ${i} ${isLowStock ? '(Low Stock)' : ''}`)
        .field(
          'description',
          `High quality ${category} item. Description for product ${i}.`,
        )
        .field('price', price.toString())
        .field('stockQuantity', stock.toString())
        .field('category', category);

      // Vary images (1, 2, or 3 images per product)
      req.attach('images', img1, 'image1.jpg');
      if (i % 2 === 0) req.attach('images', img2, 'image2.jpg');
      if (i % 3 === 0) req.attach('images', img3, 'image3.jpg');

      const res = await req.expect(201);
      productIds.push(res.body.id);
      console.log(`   📦 Created Product ${i}: Rp ${price}`);
    }

    // --- 3. CREATE 7 DAYS OF ORDERS ---
    console.log('⏳ Generating 7 days of order history...');

    const statuses = ['pending', 'shipped', 'delivered', 'cancelled'];

    // Loop for the last 7 days
    for (let day = 0; day < 7; day++) {
      const date = new Date();
      date.setDate(date.getDate() - day); // Go back 'day' days

      // Create 2 orders per day
      for (let j = 0; j < 2; j++) {
        // A. Add to Cart
        const randomProdId =
          productIds[Math.floor(Math.random() * productIds.length)];
        await request(app.getHttpServer())
          .post('/cart/add')
          .set('Authorization', `Bearer ${buyerToken}`)
          .send({ productId: randomProdId, quantity: 1 })
          .expect(201);

        // B. Checkout
        const orderRes = await request(app.getHttpServer())
          .post('/orders/checkout')
          .set('Authorization', `Bearer ${buyerToken}`)
          .send({ shippingAddress: `Jalan Mawar No. ${day + j}, Surabaya` })
          .expect(201);

        const orderId = orderRes.body.id;

        // C. Randomize Status 
        const randomStatus =
          statuses[Math.floor(Math.random() * statuses.length)];
        if (randomStatus !== 'pending') {
          await request(app.getHttpServer())
            .patch(`/orders/${orderId}/status`)
            .set('Authorization', `Bearer ${sellerToken}`)
            .send({ status: randomStatus })
            .expect(200);
        }

        // Manually update 'createdAt' in DB to simulate past dates
        await dataSource
          .createQueryBuilder()
          .update('orders')
          .set({ createdAt: date })
          .where('id = :id', { id: orderId })
          .execute();
        console.log(
          `   ➡ Order placed on ${date.toISOString().split('T')[0]} [${randomStatus}]`,
        );
      }
    }

    // --- 4. TRIGGER WEEKLY REPORT EMAIL ---
    console.log('📧 Triggering Weekly Sales Report Email...');
    const tasksService = app.get(TasksService);
    await tasksService.handleWeeklySalesSummary();
    console.log('✅ Weekly Report Sent to Seller Email');

    console.log('🎉 Seeding Complete! Restart backend server now.');
  }, 120000); // 2 minute timeout
});
