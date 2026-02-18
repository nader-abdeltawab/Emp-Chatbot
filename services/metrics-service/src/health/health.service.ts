import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateHealthDto } from './dto/update-health.dto';

@Injectable()
export class HealthService {
    constructor(private prisma: PrismaService) { }

    async updateServiceHealth(updateHealthDto: UpdateHealthDto) {
        return this.prisma.serviceHealth.upsert({
            where: { service: updateHealthDto.service },
            update: {
                status: updateHealthDto.status,
                lastCheck: new Date(),
                metadata: updateHealthDto.metadata,
            },
            create: {
                service: updateHealthDto.service,
                status: updateHealthDto.status,
                metadata: updateHealthDto.metadata,
            },
        });
    }

    async getAllServicesHealth() {
        const services = await this.prisma.serviceHealth.findMany({
            orderBy: { lastCheck: 'desc' },
        });

        return { services };
    }
}
