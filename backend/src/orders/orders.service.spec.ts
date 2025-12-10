import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Product } from 'src/products/product.entity'; // <--- Import Product
import { CartService } from 'src/cart/cart.service';
import { UsersService } from 'src/users/users.service';
import { MailerService } from '@nestjs-modules/mailer';

describe('OrdersService', () => {
  let service: OrdersService;

  const mockOrderRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockOrderItemRepo = {
    create: jest.fn(),
    save: jest.fn(),
  };

  // <--- Create Mock for Product Repository
  const mockProductRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockCartService = {
    getCart: jest.fn(),
    clearCart: jest.fn(),
  };

  const mockUsersService = {
    findOneById: jest.fn(),
  };

  const mockMailerService = {
    sendMail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getRepositoryToken(Order), useValue: mockOrderRepo },
        { provide: getRepositoryToken(OrderItem), useValue: mockOrderItemRepo },
        { provide: getRepositoryToken(Product), useValue: mockProductRepo }, // <--- Add Provider
        { provide: CartService, useValue: mockCartService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: MailerService, useValue: mockMailerService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});