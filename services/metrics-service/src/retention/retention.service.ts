import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RetentionService {
    private readonly logger = new Logger(RetentionService.name);

    constructor(private prisma: PrismaService) { }

    @Cron('0 2 * * *') // Daily at 2 AM
    async archiveOldEvents() {
        this.logger.log('Starting event archival...');

        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const result = await this.prisma.event.updateMany({
            where: {
                timestamp: {
                    lt: ninetyDaysAgo,
                },
                archived: false,
            },
            data: {
                archived: true,
            },
        });

        this.logger.log(`Archived ${result.count} events`);
    }

    async cleanupArchivedEvents(olderThan: Date) {
        this.logger.log(`Deleting archived events older than ${olderThan}`);

        const result = await this.prisma.event.deleteMany({
            where: {
                timestamp: {
                    lt: olderThan,
                },
                archived: true,
            },
        });

        this.logger.log(`Deleted ${result.count} archived events`);

        return {
            deleted: result.count,
        };
    }
}
