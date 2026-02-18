import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AggregationService {
    private readonly logger = new Logger(AggregationService.name);

    constructor(private prisma: PrismaService) { }

    @Cron('0 * * * *') // Every hour
    async computeHourlyAggregations() {
        this.logger.log('Starting hourly aggregation...');

        const now = new Date();
        const periodEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0);
        const periodStart = new Date(periodEnd.getTime() - 60 * 60 * 1000); // 1 hour ago

        await this.aggregateEvents('hourly', periodStart, periodEnd);

        this.logger.log('Hourly aggregation completed');
    }

    @Cron('0 0 * * *') // Daily at midnight
    async computeDailyAggregations() {
        this.logger.log('Starting daily aggregation...');

        const now = new Date();
        const periodEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        const periodStart = new Date(periodEnd.getTime() - 24 * 60 * 60 * 1000); // 1 day ago

        await this.aggregateEvents('daily', periodStart, periodEnd);

        this.logger.log('Daily aggregation completed');
    }

    private async aggregateEvents(aggregationType: string, periodStart: Date, periodEnd: Date) {
        // Group events by eventType and service
        const groups = await this.prisma.event.groupBy({
            by: ['eventType', 'service'],
            where: {
                timestamp: {
                    gte: periodStart,
                    lt: periodEnd,
                },
                archived: false,
            },
            _count: true,
        });

        // Create aggregates
        for (const group of groups) {
            await this.prisma.eventAggregate.upsert({
                where: {
                    eventType_service_aggregationType_periodStart: {
                        eventType: group.eventType,
                        service: group.service,
                        aggregationType,
                        periodStart,
                    },
                },
                update: {
                    count: group._count,
                    periodEnd,
                },
                create: {
                    eventType: group.eventType,
                    service: group.service,
                    aggregationType,
                    periodStart,
                    periodEnd,
                    count: group._count,
                },
            });
        }
    }
}
