import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
    constructor(private prisma: PrismaService) { }

    async getSummary(startDate?: Date, endDate?: Date) {
        const where: any = { archived: false };

        if (startDate || endDate) {
            where.timestamp = {};
            if (startDate) where.timestamp.gte = startDate;
            if (endDate) where.timestamp.lte = endDate;
        }

        // Check if we should use aggregates (for date ranges > 90 days)
        const daysDiff = startDate && endDate
            ? (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
            : 0;

        console.log(`[AnalyticsService] Getting summary for range: ${startDate?.toISOString()} to ${endDate?.toISOString()} (${daysDiff.toFixed(1)} days)`);

        if (daysDiff > 90) {
            console.log(`[AnalyticsService] Using pre-computed aggregates (long range)`);
            return this.getSummaryFromAggregates(startDate, endDate);
        }

        console.log(`[AnalyticsService] Querying raw events directly (short/medium range)`);

        // For smaller ranges, query events directly
        const [totalMessages, totalUsers, totalSessions, eventTypes] = await Promise.all([
            this.prisma.event.count({ where: { ...where, eventType: 'message_sent' } }),
            this.prisma.event.groupBy({
                by: ['userId'],
                where: { ...where, userId: { not: null } },
                _count: true,
            }),
            this.prisma.event.groupBy({
                by: ['sessionId'],
                where: { ...where, sessionId: { not: null } },
                _count: true,
            }),
            this.prisma.event.groupBy({
                by: ['eventType'],
                where,
                _count: true,
                orderBy: { _count: { eventType: 'desc' } },
                take: 5,
            }),
        ]);

        return {
            totalMessages,
            totalUsers: totalUsers.length,
            totalSessions: totalSessions.length,
            topEventTypes: eventTypes.map(e => ({
                type: e.eventType,
                count: e._count,
            })),
        };
    }

    private async getSummaryFromAggregates(startDate?: Date, endDate?: Date) {
        const where: any = {};

        if (startDate || endDate) {
            where.periodStart = {};
            if (startDate) where.periodStart.gte = startDate;
            if (endDate) where.periodStart.lte = endDate;
        }

        const aggregates = await this.prisma.eventAggregate.findMany({
            where: { ...where, aggregationType: 'daily' },
        });

        const summary = aggregates.reduce((acc, agg) => {
            if (agg.eventType === 'message_sent') {
                acc.totalMessages += agg.count;
            }
            if (!acc.eventTypeCounts[agg.eventType]) {
                acc.eventTypeCounts[agg.eventType] = 0;
            }
            acc.eventTypeCounts[agg.eventType] += agg.count;
            return acc;
        }, { totalMessages: 0, eventTypeCounts: {} as Record<string, number> });

        return {
            totalMessages: summary.totalMessages,
            totalUsers: 0, // Would need separate user tracking
            totalSessions: 0, // Would need separate session tracking
            topEventTypes: Object.entries(summary.eventTypeCounts)
                .map(([type, count]) => ({ type, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5),
        };
    }
}
