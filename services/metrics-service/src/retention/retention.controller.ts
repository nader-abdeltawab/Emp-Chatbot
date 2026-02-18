import { Controller, Post, Body } from '@nestjs/common';
import { RetentionService } from './retention.service';

@Controller('api/metrics/admin')
export class RetentionController {
    constructor(private readonly retentionService: RetentionService) { }

    @Post('cleanup')
    async cleanup(@Body('olderThan') olderThan: string) {
        return this.retentionService.cleanupArchivedEvents(new Date(olderThan));
    }
}
