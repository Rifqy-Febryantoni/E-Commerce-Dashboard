import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { DashboardService } from 'src/dashboard/dashboard.service'; // Ensure path is correct for your setup
import { MailerService } from '@nestjs-modules/mailer';

describe('TasksService', () => {
  let service: TasksService;

  const mockDashboardService = {
    getSalesAnalytics: jest.fn(),
  };

  const mockMailerService = {
    sendMail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: DashboardService, useValue: mockDashboardService },
        { provide: MailerService, useValue: mockMailerService },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});