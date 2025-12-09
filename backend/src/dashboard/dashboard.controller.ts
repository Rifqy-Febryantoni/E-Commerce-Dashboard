import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from 'src/auth/guards/roles.guard';
import { DashboardService } from './dashboard.service';

// Controller that handles all /dashboard routes
@Controller('dashboard')
// Apply authentication + role-based authorization to all routes in this controller
@UseGuards(JwtAuthGuard, RolesGuard)
// Only users with the "seller" role can access these routes
@Roles('seller')
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  // GET /dashboard
  // Returns dashboard analytics data for the seller
  @Get()
  getDashboard() {
    // Call the service to fetch analytics (e.g., sales, revenue, orders)
    return this.dashboardService.getDashboardAnalytics();
  }
}
