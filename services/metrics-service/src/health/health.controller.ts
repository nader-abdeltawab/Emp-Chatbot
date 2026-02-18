import { Controller, Post, Get, Body } from '@nestjs/common';
import { HealthService } from './health.service';
import { UpdateHealthDto } from './dto/update-health.dto';

@Controller('api/metrics/health')
export class HealthController {
    constructor(private readonly healthService: HealthService) { }

    @Post()
    async updateHealth(@Body() updateHealthDto: UpdateHealthDto) {
        return this.healthService.updateServiceHealth(updateHealthDto);
    }

    @Get()
    async getHealth() {
        return this.healthService.getAllServicesHealth();
    }
}
