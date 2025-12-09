import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule'; // Allows scheduling of tasks
import { DashboardService } from 'src/dashboard/dashboard.service'; // To fetch analytics data
import { MailerService } from '@nestjs-modules/mailer'; // To send emails

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);
  // Logger helps track when the task runs and if there are errors

  constructor(
    private dashboardService: DashboardService,
    // Inject DashboardService to get sales, orders, and product analytics
    private mailerService: MailerService,
    // Inject MailerService to send emails to the seller/admin
  ) {}

  // Schedule a cron job to run every Monday at 9:00 AM
  @Cron('0 9 * * 1')
  // Cron syntax: minute(0) hour(9) dayOfMonth(*) month(*) dayOfWeek(1=Monday)
  async handleWeeklySalesSummary() {
    this.logger.log('Running Weekly Sales Report...');
    // Log to console or NestJS logs when the task starts

    // Fetch dashboard analytics to include in the email
    const analytics = await this.dashboardService.getDashboardAnalytics();

    // Use seller/admin email from environment variable
    const sellerEmail = process.env.MAIL_USER;

    // Send weekly sales summary email
    await this.mailerService.sendMail({
      to: sellerEmail,
      subject: 'Weekly Sales Summary Report',
      html: `
        <h2>Weekly Sales Overview</h2>
        <p>Total Revenue (All Time): <strong>$${analytics.totalRevenue}</strong></p>
        <p>Total Orders: ${analytics.totalOrders}</p>
        <p>Top Selling Item: ${analytics.topSellingProducts[0]?.name || 'N/A'}</p>
        <p>Low Stock Items: ${analytics.lowStockItems.length}</p>
      `,
    });

    this.logger.log('Weekly Sales Report Sent Successfully.');
    // Log completion to track success or failures
  }
}
