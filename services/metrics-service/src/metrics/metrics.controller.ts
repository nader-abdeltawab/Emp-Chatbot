import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateEventsBatchDto } from './dto/create-events-batch.dto';

@Controller('api/metrics')
export class MetricsController {
    constructor(private readonly metricsService: MetricsService) { }

    @Post('events')
    async createEvent(@Body() createEventDto: CreateEventDto) {
        return this.metricsService.createEvent(createEventDto);
    }

    @Post('events/batch')
    async createEventsBatch(@Body() createEventsBatchDto: CreateEventsBatchDto) {
        return this.metricsService.createEventsBatch(createEventsBatchDto.events);
    }

    @Get('events')
    async getEvents(
        @Query('eventType') eventType?: string,
        @Query('service') service?: string,
        @Query('userId') userId?: string,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.metricsService.getEvents({
            eventType,
            service,
            userId,
            startDate: startDate ? new Date(startDate) : undefined,
            endDate: endDate ? new Date(endDate) : undefined,
            page: page ? parseInt(page) : undefined,
            limit: limit ? parseInt(limit) : undefined,
        });
    }
}
