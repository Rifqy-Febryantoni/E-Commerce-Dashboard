import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { DashboardModule } from 'src/dashboard/dashboard.module';

@Module({
  imports: [DashboardModule],
  // Import DashboardModule so that TasksService can use DashboardService
  // This allows tasks like scheduled reports, analytics updates, or background processing
  // that depend on dashboard data

  providers: [TasksService],
  // Registers TasksService in the NestJS dependency injection system
  // Makes it available for use in other modules if exported (not exported here)
})
export class TasksModule {}
