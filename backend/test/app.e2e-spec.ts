import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { ConfigService } from '@nestjs/config';
import { Connection } from 'typeorm';
import { TasksService } from './../src/tasks/tasks.service';

const fakeImage1 = Buffer.from('fake-image-content-1');

describe('AppController (e2e)', () => {
  jest.setTimeout(60000);
  let app: INestApplication;
  let connection: Connection;
  let adminEmail: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
    connection = app.get(Connection);
    const configService = app.get(ConfigService);
    adminEmail = configService.get<string>('MAIL_USER') || 'default@email.com';
  });

  beforeEach(async () => {
    await connection.synchronize(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer()).get('/').expect(200);
  });

  // =============================================================
  //                      AUTH TESTS
  // =============================================================
  describe('/auth', () => {
    const testUser = { email: 'test@example.com', password: 'password123' };

    it('Register Success', () => request(app.getHttpServer()).post('/auth/register').send(testUser).expect(201));
    
    it('Register Conflict', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      return request(app.getHttpServer()).post('/auth/register').send(testUser).expect(409);
    });

    it('Login Success', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      return request(app.getHttpServer()).post('/auth/login').send(testUser).expect(200)
        .then(res => {
          expect(res.body).toHaveProperty('access_token');
          expect(res.body).toHaveProperty('refresh_token');
        });
    });

    it('Login Failed (Wrong Password)', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      return request(app.getHttpServer()).post('/auth/login').send({ email: testUser.email, password: 'wrongpassword' }).expect(401);
    });

    it('Login Failed (User Not Found)', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'wrong@format.com', password: 'wrong' }) 
        .expect(401);
    });

    it('Refresh Token Success', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      const login = await request(app.getHttpServer()).post('/auth/login').send(testUser);
      return request(app.getHttpServer()).post('/auth/refresh').set('Authorization', `Bearer ${login.body.refresh_token}`).expect(200);
    });

    it('Logout Success', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      const login = await request(app.getHttpServer()).post('/auth/login').send(testUser);
      return request(app.getHttpServer()).post('/auth/logout').set('Authorization', `Bearer ${login.body.access_token}`).expect(200);
    });
  });

  // =============================================================
  //                      PRODUCT TESTS
  // =============================================================
  describe('/products', () => {
    let sellerToken: string;
    let customerToken: string;

    beforeEach(async () => {
      // Create users
      await request(app.getHttpServer()).post('/auth/register').send({ email: 's@t.com', password: 'password123', role: 'seller' });
      sellerToken = (await request(app.getHttpServer()).post('/auth/login').send({ email: 's@t.com', password: 'password123' })).body.access_token;
      
      await request(app.getHttpServer()).post('/auth/register').send({ email: 'c@t.com', password: 'password123', role: 'customer' });
      customerToken = (await request(app.getHttpServer()).post('/auth/login').send({ email: 'c@t.com', password: 'password123' })).body.access_token;
    });

    it('Create Product (Success)', () => {
      return request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`).set('Content-Type', 'multipart/form-data')
        .field('name', 'P1').field('price', '100').field('stockQuantity', '10').field('category', 'C').field('description', 'D')
        .attach('images', fakeImage1, '1.jpg')
        .expect(201);
    });

    it('Create Product (Forbidden for Customer)', () => {
      return request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${customerToken}`).expect(403);
    });

    it('Get Product By ID (Success)', async () => {
      const p = await request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`).field('name', 'P1').field('price', '10').field('stockQuantity', '10').field('category', 'C').field('description', 'D').attach('images', fakeImage1, '1.jpg');
      return request(app.getHttpServer()).get(`/products/${p.body.id}`).expect(200);
    });

    it('Get Product By ID (Not Found)', () => {
      return request(app.getHttpServer()).get('/products/00000000-0000-0000-0000-000000000000').expect(404);
    });

    it('Search Products', async () => {
      await request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`).field('name', 'FindMe').field('price', '10').field('stockQuantity', '10').field('category', 'C').field('description', 'D').attach('images', fakeImage1, '1.jpg');
      return request(app.getHttpServer()).get('/products?search=FindMe').expect(200).then(res => expect(res.body.data[0].name).toBe('FindMe'));
    });

    it('Update Product (Success)', async () => {
      const p = await request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`).field('name', 'Old').field('price', '10').field('stockQuantity', '10').field('category', 'C').field('description', 'D').attach('images', fakeImage1, '1.jpg');
      return request(app.getHttpServer()).patch(`/products/${p.body.id}`).set('Authorization', `Bearer ${sellerToken}`).send({ name: 'New' }).expect(200);
    });

    it('Delete Product (Success)', async () => {
      const p = await request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`).field('name', 'Del').field('price', '10').field('stockQuantity', '10').field('category', 'C').field('description', 'D').attach('images', fakeImage1, '1.jpg');
      return request(app.getHttpServer()).delete(`/products/${p.body.id}`).set('Authorization', `Bearer ${sellerToken}`).expect(204);
    });
  });

  // =============================================================
  //                      CART & ORDERS (EDGE CASES)
  // =============================================================
  describe('/cart and /orders', () => {
    let sellerToken: string;
    let customerToken: string;
    let productId: string;

    beforeEach(async () => {
      // Setup users
      await request(app.getHttpServer()).post('/auth/register').send({ email: 's@t.com', password: 'password123', role: 'seller' });
      sellerToken = (await request(app.getHttpServer()).post('/auth/login').send({ email: 's@t.com', password: 'password123' })).body.access_token;
      
      await request(app.getHttpServer()).post('/auth/register').send({ email: adminEmail, password: 'password123', role: 'customer' });
      customerToken = (await request(app.getHttpServer()).post('/auth/login').send({ email: adminEmail, password: 'password123' })).body.access_token;

      // Setup Product with Stock = 5
      const p = await request(app.getHttpServer()).post('/products').set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'P1').field('price', '50').field('stockQuantity', '5').field('category', 'C').field('description', 'D').attach('images', fakeImage1, '1.jpg');
      productId = p.body.id;
    });

    // --- CART EDGE CASES ---
    it('Add to Cart - Success', () => {
      return request(app.getHttpServer()).post('/cart/add').set('Authorization', `Bearer ${customerToken}`).send({ productId, quantity: 2 }).expect(201);
    });

    it('Add to Cart - Fail (Not Enough Stock)', () => {
      // Stock is 5, trying to add 10
      return request(app.getHttpServer()).post('/cart/add').set('Authorization', `Bearer ${customerToken}`).send({ productId, quantity: 10 }).expect(400);
    });

    it('Update Cart Item - Fail (Not Enough Stock)', async () => {
      await request(app.getHttpServer()).post('/cart/add').set('Authorization', `Bearer ${customerToken}`).send({ productId, quantity: 1 });
      const cart = await request(app.getHttpServer()).get('/cart').set('Authorization', `Bearer ${customerToken}`);
      // Try to update to 100
      return request(app.getHttpServer()).patch(`/cart/item/${cart.body.items[0].id}`).set('Authorization', `Bearer ${customerToken}`).send({ quantity: 100 }).expect(400);
    });

    // --- ORDER EDGE CASES ---
    it('Checkout - Fail (Empty Cart)', () => {
      return request(app.getHttpServer()).post('/orders/checkout').set('Authorization', `Bearer ${customerToken}`).send({ shippingAddress: 'Home' }).expect(400);
    });

    it('Cancel Order - Fail (Order Not Found)', () => {
      return request(app.getHttpServer()).patch('/orders/00000000-0000-0000-0000-000000000000/cancel').set('Authorization', `Bearer ${customerToken}`).expect(404);
    });

    it('Cancel Order - Fail (Already Shipped)', async () => {
      // 1. Buy Item
      await request(app.getHttpServer()).post('/cart/add').set('Authorization', `Bearer ${customerToken}`).send({ productId, quantity: 1 });
      const order = await request(app.getHttpServer()).post('/orders/checkout').set('Authorization', `Bearer ${customerToken}`).send({ shippingAddress: 'Home' });
      
      // 2. Seller Marks Shipped
      await request(app.getHttpServer()).patch(`/orders/${order.body.id}/status`).set('Authorization', `Bearer ${sellerToken}`).send({ status: 'shipped' });

      // 3. Customer tries to cancel
      return request(app.getHttpServer()).patch(`/orders/${order.body.id}/cancel`).set('Authorization', `Bearer ${customerToken}`).expect(400);
    });

    // --- SELLER EDGE CASES ---
    it('Seller Dashboard - Success (with Cron)', async () => {
      const tasksService = app.get(TasksService);
      await tasksService.handleWeeklySalesSummary();
      return request(app.getHttpServer()).get('/dashboard').set('Authorization', `Bearer ${sellerToken}`).expect(200);
    });

    it('Update Order Status - Fail (Invalid Status)', async () => {
      // Create Order
      await request(app.getHttpServer()).post('/cart/add').set('Authorization', `Bearer ${customerToken}`).send({ productId, quantity: 1 });
      const order = await request(app.getHttpServer()).post('/orders/checkout').set('Authorization', `Bearer ${customerToken}`).send({ shippingAddress: 'Home' });

      // Send bad status
      return request(app.getHttpServer()).patch(`/orders/${order.body.id}/status`).set('Authorization', `Bearer ${sellerToken}`).send({ status: 'invalid-status' }).expect(400);
    });
  });
});