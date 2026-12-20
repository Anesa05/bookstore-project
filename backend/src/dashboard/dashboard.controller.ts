import { Controller, Get } from '@nestjs/common';
import { AdminOnly } from '../auth/admin-only.decorator.js';
import { DashboardService, type DashboardStats } from './dashboard.service.js';

@Controller('admin/dashboard')
@AdminOnly()
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  stats(): Promise<DashboardStats> {
    return this.dashboard.stats();
  }
}
