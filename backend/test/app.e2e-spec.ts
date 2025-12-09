import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { ConfigService } from '@nestjs/config';
import { Connection } from 'typeorm';
import { TasksService } from './../src/tasks/tasks.service';

const fakeImage1 = Buffer.from('fake-image-content-1');
const fakeImage2 = Buffer.from('fake-image-content-2');

describe('AppController (e2e)', () => {
  jest.setTimeout(30000);

  let app: INestApplication;
  let connection: Connection;
  let adminEmail: string; // Will be loaded from .env via ConfigService

  // ---------------------------
  // BEFORE ALL TESTS
  // ---------------------------
  beforeAll(async () => {
    // Create the NestJS testing module using the real AppModule
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    // Create the application instance
    app = moduleFixture.createNestApplication();

    // Add global validation pipes (same behaviour as production)
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );

    await app.init();

    // Get active database connection (TypeORM)
    connection = app.get(Connection);

    // Read admin email from environment (used in email-related tests)
    const configService = app.get(ConfigService);
    adminEmail = configService.get<string>('MAIL_USER') || 'default@email.com';
  });

  // ---------------------------
  // BEFORE EACH TEST
  // ---------------------------
  beforeEach(async () => {
    // Reset the entire database before every test.
    // Ensures tests do not interfere with each other.
    await connection.synchronize(true);
  });

  // ---------------------------
  // AFTER ALL TESTS
  // ---------------------------
  afterAll(async () => {
    // Clean up and close the application
    await app.close();
  });

  // ---------------------------
  // BASIC ROOT ENDPOINT TEST
  // ---------------------------
  it('/ (GET)', () => {
    // Ensures the root route returns 200 OK
    return request(app.getHttpServer()).get('/').expect(200);
  });

  // =============================================================
  //                      AUTH TESTS
  // =============================================================
  describe('/auth', () => {
    // Sample user for testing
    const testUser = { email: 'test@example.com', password: 'mypassword123' };

    // ---------------------------
    // REGISTER SUCCESS
    // ---------------------------
    it('POST /auth/register - Success', () =>
      request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(201)); // Should return 201 CREATED

    // ---------------------------
    // REGISTER CONFLICT (email already exists)
    // ---------------------------
    it('POST /auth/register - Conflict', async () => {
      // First registration (should be OK)
      await request(app.getHttpServer()).post('/auth/register').send(testUser);

      // Second registration with same email must fail with 409
      return request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(409);
    });

    // ---------------------------
    // REGISTER VALIDATION ERROR
    // ---------------------------
    it('POST /auth/register - Bad Request', () =>
      request(app.getHttpServer())
        .post('/auth/register')
        // invalid email and too-short password → should trigger class-validator error
        .send({ email: 'bad', password: '1' })
        .expect(400));

    // ---------------------------
    // LOGIN SUCCESS
    // ---------------------------
    it('POST /auth/login - Success', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(testUser);
      return request(app.getHttpServer())
        .post('/auth/login')
        .send(testUser)
        .expect(200)
        .then((res) => {
          expect(res.body).toHaveProperty('access_token');
          expect(res.body).toHaveProperty('refresh_token');
        });
    });
  });

  // --- Product Tests ---
  describe('/products', () => {
    let sellerToken: string;     // Token untuk user dengan role 'seller'
    let customerToken: string;   // Token untuk user dengan role 'customer'

    beforeEach(async () => {
      // --------------------------------------------
      // 1. REGISTER SELLER
      // --------------------------------------------
      await request(app.getHttpServer()).post('/auth/register').send({
        email: 'seller@test.com',
        password: 'password123',
        role: 'seller', // role seller memiliki akses untuk membuat produk
      });

      // LOGIN SELLER → ambil access token
      const sellerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'seller@test.com', password: 'password123' });
      sellerToken = sellerLogin.body.access_token;

      // --------------------------------------------
      // 2. REGISTER CUSTOMER
      // --------------------------------------------
      await request(app.getHttpServer()).post('/auth/register').send({
        email: 'customer@test.com',
        password: 'password123',
        role: 'customer', // customer tidak boleh membuat produk
      });

      // LOGIN CUSTOMER → ambil access token
      const customerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'customer@test.com', password: 'password123' });
      customerToken = customerLogin.body.access_token;
    });

    // ---------------------------------------------------------------
    // CREATE PRODUCT (SELLER) WITH MULTIPLE IMAGES
    // ---------------------------------------------------------------
    it('POST /products - Success (Seller with Images)', () => {
      return request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`) // seller-only access
        .set('Content-Type', 'multipart/form-data')
        .field('name', 'Test Product')
        .field('description', 'Description')
        .field('price', '100')
        .field('stockQuantity', '50')
        .field('category', 'Electronics')
        // Attach 2 fake images (buffers)
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg')
        .expect(201)
        .then((res) => {
          // Pastikan product memiliki 2 images dan SKU otomatis dibuat
          expect(res.body.images).toHaveLength(2);
          expect(res.body.sku).toBeDefined();
        });
    });

    // ---------------------------------------------------------------
    // CREATE PRODUCT (CUSTOMER) - SHOULD BE FORBIDDEN
    // ---------------------------------------------------------------
    it('POST /products - Forbidden (Customer)', () => {
      return request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .field('name', 'Test Product')
        .field('price', '100')
        .attach('images', fakeImage1, 'img1.jpg')
        .expect(403); // Forbidden
    });

    // ---------------------------------------------------------------
    // GET PRODUCTS WITH SEARCH QUERY (PUBLIC ACCESS)
    // ---------------------------------------------------------------
    it('GET /products - Success (Public)', async () => {
      // Create product “UniqueProduct”
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'UniqueProduct')
        .field('description', 'Desc')
        .field('price', '100')
        .field('stockQuantity', '50')
        .field('category', 'Electronics')
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg');

      // Search using query ?search=Unique
      return request(app.getHttpServer())
        .get('/products?search=Unique')
        .expect(200)
        .then((res) => {
          expect(res.body.data[0].name).toEqual('UniqueProduct');
        });
    });

    // ---------------------------------------------------------------
    // UPDATE PRODUCT (SELLER) - SHOULD SUCCEED
    // ---------------------------------------------------------------
    it('PATCH /products/:id - Success (Seller)', async () => {
      // Create product first
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'Old')
        .field('description', 'Desc')
        .field('price', '50')
        .field('stockQuantity', '10')
        .field('category', 'Electronics')
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg');

      // Update product name
      return request(app.getHttpServer())
        .patch(`/products/${createRes.body.id}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ name: 'New' })
        .expect(200);
    });

    // ---------------------------------------------------------------
    // DELETE PRODUCT (SELLER) - SHOULD SUCCEED
    // ---------------------------------------------------------------
    it('DELETE /products/:id - Success (Seller)', async () => {
      // Create product first
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'Del')
        .field('description', 'Desc')
        .field('price', '10')
        .field('stockQuantity', '5')
        .field('category', 'Electronics')
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg');

      // Delete product
      return request(app.getHttpServer())
        .delete(`/products/${createRes.body.id}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(204); // no content
    });

    // ---------------------------------------------------------------
    // PRODUCT FILTERING (CATEGORY FILTER)
    // ---------------------------------------------------------------
    it('GET /products - Advanced Filter', async () => {
      // Create Electronics item
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'Laptop')
        .field('price', '1000')
        .field('category', 'Electronics')
        .field('description', 'desc')
        .field('stockQuantity', '5')
        .attach('images', fakeImage1, '1.jpg')
        .attach('images', fakeImage2, '2.jpg');

      // Create Furniture item
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .field('name', 'Chair')
        .field('price', '50')
        .field('category', 'Furniture')
        .field('description', 'desc')
        .field('stockQuantity', '10')
        .attach('images', fakeImage1, '1.jpg')
        .attach('images', fakeImage2, '2.jpg');

      // Filter by category
      await request(app.getHttpServer())
        .get('/products?category=Furniture')
        .expect(200)
        .then((res) => {
          expect(res.body.data[0].name).toEqual('Chair');
        });
    });
  });

  // --- Cart & Order Tests ---
  describe('/cart and /orders', () => {
    let sellerToken: string;
    let customerToken: string;
    let productId: string;

    // ---------------------------------------------------------
    // Setup: Register seller & customer, login, and create product
    // ---------------------------------------------------------
    beforeEach(async () => {
      // Register a seller account
      await request(app.getHttpServer()).post('/auth/register').send({
        email: 'seller@test.com',
        password: 'password123',
        role: 'seller',
      });

      // Login seller and store token
      const sellerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'seller@test.com', password: 'password123' });
      sellerToken = sellerLogin.body.access_token;

      // Register a customer (using adminEmail to trigger notification tests)
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: adminEmail, password: 'password123', role: 'customer' });

      // Login customer and store token
      const customerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: adminEmail, password: 'password123' });
      customerToken = customerLogin.body.access_token;

      // Create a product owned by the seller
      const prodRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg')
        .field('name', 'Item')
        .field('description', 'desc')
        .field('price', '50')
        .field('stockQuantity', '12')
        .field('category', 'General')
        .expect(201);

      // Save product ID for later use
      productId = prodRes.body.id;
    });

    // ---------------------------------------------------------
    // Test 1: Add item to cart → Update quantity → Remove item
    // ---------------------------------------------------------
    it('Cart Management: Update Quantity & Remove Item', async () => {
      // Add product to cart
      await request(app.getHttpServer())
        .post('/cart/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 1 })
        .expect(201);

      // Fetch current cart to get cart item ID
      const cartRes = await request(app.getHttpServer())
        .get('/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);
      const itemId = cartRes.body.items[0].id;

      // Update quantity from 1 → 5
      await request(app.getHttpServer())
        .patch(`/cart/item/${itemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 5 })
        .expect(200)
        .then((res) => {
          expect(res.body.items[0].quantity).toBe(5);
        });

      // Remove item from cart
      await request(app.getHttpServer())
        .delete(`/cart/item/${itemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .then((res) => {
          expect(res.body.items.length).toBe(0);
        });
    });

    // ---------------------------------------------------------
    // Test 2: Checkout and then cancel the order
    // ---------------------------------------------------------
    it('Order Flow: Checkout & Cancel Order', async () => {
      // Add product to cart
      await request(app.getHttpServer())
        .post('/cart/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 1 })
        .expect(201);

      // Checkout to create an order
      const orderRes = await request(app.getHttpServer())
        .post('/orders/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ shippingAddress: 'Home' })
        .expect(201);

      // Cancel the created order
      await request(app.getHttpServer())
        .patch(`/orders/${orderRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .then((res) => {
          expect(res.body.status).toEqual('cancelled');
        });
    });

    // ---------------------------------------------------------
    // Test 3: Full purchase flow including email triggers & pagination
    // ---------------------------------------------------------
    it('Full Purchase Flow (Triggers Emails)', async () => {
      // Add 3 items → stock decreases (should trigger low-stock email)
      await request(app.getHttpServer())
        .post('/cart/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 3 })
        .expect(201);

      // Checkout
      await request(app.getHttpServer())
        .post('/orders/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ shippingAddress: 'Address' })
        .expect(201);

      // Cart should now be empty after checkout
      await request(app.getHttpServer())
        .get('/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .then((res) => {
          expect(res.body.items.length).toBe(0);
        });

      // Check that order appears in paginated order history
      await request(app.getHttpServer())
        .get('/orders/history')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .then((res) => {
          expect(res.body.data.length).toBe(1); // pagination uses .data
        });
    });

    // ---------------------------------------------------------
    // Test 4: Filter order history by status
    // ---------------------------------------------------------
    it('GET /orders/history - Filter by Status', async () => {
      // Add item to cart
      await request(app.getHttpServer())
        .post('/cart/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 1 });

      // Checkout to generate an order (default: pending)
      await request(app.getHttpServer())
        .post('/orders/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ shippingAddress: 'Addr' });

      // Retrieve order history filtered by status
      return request(app.getHttpServer())
        .get('/orders/history?status=pending')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .then((res) => {
          expect(res.body.data[0].status).toEqual('pending');
        });
    });
  });

  // --- Seller Dashboard Tests ---
  describe('/orders (Seller)', () => {
    let sellerToken: string;
    let customerToken: string;
    let orderId: string;

    // ---------------------------------------------------------
    // Setup before each test:
    // - Register and log in a seller
    // - Register and log in a customer
    // - Create a product owned by the seller
    // - Customer purchases the product (creates an order)
    // ---------------------------------------------------------
    beforeEach(async () => {
      // Use a unique seller email each run to avoid conflicts
      const sellerEmail = `seller_${Date.now()}@test.com`;

      // Register seller
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: sellerEmail, password: 'password123', role: 'seller' });

      // Login seller
      const sellerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: sellerEmail, password: 'password123' });
      sellerToken = sellerLogin.body.access_token;

      // Register customer using adminEmail (so email notifications go to you)
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: adminEmail, password: 'password123', role: 'customer' });

      // Login customer
      const customerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: adminEmail, password: 'password123' });
      customerToken = customerLogin.body.access_token;

      // Seller creates a product
      const prodRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .attach('images', fakeImage1, 'img1.jpg')
        .attach('images', fakeImage2, 'img2.jpg')
        .field('name', 'Order Item')
        .field('description', 'desc')
        .field('price', '10')
        .field('stockQuantity', '100')
        .field('category', 'General')
        .expect(201);

      // Customer adds product to cart
      await request(app.getHttpServer())
        .post('/cart/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId: prodRes.body.id, quantity: 1 });

      // Customer completes checkout → Creates an order
      const orderRes = await request(app.getHttpServer())
        .post('/orders/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ shippingAddress: 'Addr' });

      // Store order ID for seller-related operations
      orderId = orderRes.body.id;
    });

    // ---------------------------------------------------------
    // Test 1: Seller updates order status (e.g., shipped)
    // ---------------------------------------------------------
    it('PATCH /orders/:id/status - Success', () => {
      return request(app.getHttpServer())
        .patch(`/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ status: 'shipped' }) // New status
        .expect(200)
        .then((res) => {
          expect(res.body.status).toEqual('shipped');
        });
    });

    // ---------------------------------------------------------
    // Test 2: Seller retrieves all their orders
    // ---------------------------------------------------------
    it('GET /orders - Success', () => {
      return request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(200); // Just checks endpoint is reachable and authenticated
    });

    // ---------------------------------------------------------
    // Test 3: Seller Dashboard Analytics
    // - Calls weekly summary job manually
    // - Ensures dashboard returns required analytics fields
    // ---------------------------------------------------------
    it('GET /dashboard - Success (Analytics)', async () => {
      // Trigger background job manually for testing email summary
      const tasksService = app.get(TasksService);
      await tasksService.handleWeeklySalesSummary();

      // Seller retrieves dashboard analytics
      return request(app.getHttpServer())
        .get('/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`)
        .expect(200)
        .then((res) => {
          // Expect dashboard to include financial metrics
          expect(res.body).toHaveProperty('totalRevenue');
        });
    });
  });
});
