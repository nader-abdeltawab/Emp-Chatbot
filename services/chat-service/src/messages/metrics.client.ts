import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class MetricsClient {
    private readonly logger = new Logger(MetricsClient.name);
    private readonly metricsUrl: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) {
        this.metricsUrl = this.configService.get<string>('METRICS_SERVICE_URL') || 'http://localhost:3002';
    }

    async reportEvent(eventType: string, userId: string, sessionId?: string, metadata?: any) {
        try {
            const payload = {
                eventType,
                service: 'chat-service',
                userId,
                sessionId,
                metadata,
                timestamp: new Date().toISOString(),
            };

            await firstValueFrom(this.httpService.post(`${this.metricsUrl}/api/metrics/events`, payload));
            this.logger.log(`Event reported: ${eventType} for user ${userId}`);
        } catch (error) {
            this.logger.error(`Failed to report metric event: ${error.message}`);
        }
    }
}
