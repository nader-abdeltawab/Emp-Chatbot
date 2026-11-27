import { Module, Global } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";

export const REDIS_CLIENT = "REDIS_CLIENT";

@Global()
@Module({
    providers: [
        {
            provide: REDIS_CLIENT,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const host = config.get<string>("REDIS_HOST") ?? "localhost";
                const port = config.get<number>("REDIS_PORT") ?? 6379;
                const client = new Redis({
                    host,
                    port,
                    password: config.get<string>("REDIS_PASSWORD") || undefined,
                    lazyConnect: false,
                    // Fail fast instead of hanging requests when Redis is unavailable
                    maxRetriesPerRequest: 2,
                    retryStrategy: (times: number) => Math.min(times * 500, 5000),
                });
                client.on("connect", () =>
                    console.log(`[Redis] Connected to ${host}:${port}`),
                );
                client.on("error", (err: Error) =>
                    console.error("[Redis] Connection error:", err.message),
                );
                return client;
            },
        },
    ],
    exports: [REDIS_CLIENT],
})
export class RedisModule {}
