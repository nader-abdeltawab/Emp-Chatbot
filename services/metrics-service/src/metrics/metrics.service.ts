import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class MetricsService {
    constructor(private prisma: PrismaService) { }

    async createEvent(createEventDto: CreateEventDto) {
        return this.prisma.event.create({
            data: createEventDto,
        });
    }

    async createEventsBatch(events: CreateEventDto[]) {
        const results = await this.prisma.event.createMany({
            data: events,
            skipDuplicates: true,
        });

        return {
            inserted: results.count,
            failed: events.length - results.count,
        };
    }

    async getEvents(filters: {
        eventType?: string;
        service?: string;
        userId?: string;
        startDate?: Date;
        endDate?: Date;
        page?: number;
        limit?: number;
    }) {
        const { eventType, service, userId, startDate, endDate, page = 1, limit = 50 } = filters;

        const where: any = {
            archived: false,
        };

        if (eventType) where.eventType = eventType;
        if (service) where.service = service;
        if (userId) where.userId = userId;
        if (startDate || endDate) {
            where.timestamp = {};
            if (startDate) where.timestamp.gte = startDate;
            if (endDate) where.timestamp.lte = endDate;
        }

        const [events, total] = await Promise.all([
            this.prisma.event.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { timestamp: 'desc' },
            }),
            this.prisma.event.count({ where }),
        ]);

        return {
            events,
            total,
            page,
            limit,
        };
    }
}
