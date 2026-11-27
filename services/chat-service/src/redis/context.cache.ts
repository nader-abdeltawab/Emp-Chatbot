import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { REDIS_CLIENT } from "./redis.module";

export interface ContextMessage {
    role: "user" | "assistant";
    content: string;
}

@Injectable()
export class ContextCacheService {
    /** Maximum individual messages kept per session (10 turns = 20 messages) */
    private readonly maxMessages: number;
    /** TTL in seconds — reset on every new message (default 4 hours) */
    private readonly ttlSeconds: number;

    constructor(
        @Inject(REDIS_CLIENT) private readonly redis: Redis,
        private readonly config: ConfigService,
    ) {
        this.maxMessages = (config.get<number>("CONTEXT_WINDOW") ?? 10) * 2;
        this.ttlSeconds = config.get<number>("CONTEXT_TTL_SECONDS") ?? 14400;
    }

    /** Redis key for a session */
    private key(chatId: string): string {
        return `chat:ctx:${chatId}`;
    }

    /**
     * Retrieve the cached context window for a session.
     * Returns null on a cache miss so the caller can rebuild from DB.
     */
    async getContext(chatId: string): Promise<ContextMessage[] | null> {
        try {
            const items = await this.redis.lrange(this.key(chatId), 0, -1);
            if (items.length === 0) return null;
            return items.map((item) => JSON.parse(item) as ContextMessage);
        } catch (err) {
            console.error("[ContextCache] getContext error:", err);
            return null;
        }
    }

    /**
     * Append one or more messages to the session cache.
     * Trims to the window limit and resets TTL.
     */
    async appendMessages(chatId: string, messages: ContextMessage[]): Promise<void> {
        if (messages.length === 0) return;
        try {
            const k = this.key(chatId);
            const pipeline = this.redis.pipeline();
            for (const msg of messages) {
                pipeline.rpush(k, JSON.stringify(msg));
            }
            // Keep only the most recent maxMessages entries
            pipeline.ltrim(k, -this.maxMessages, -1);
            pipeline.expire(k, this.ttlSeconds);
            await pipeline.exec();
        } catch (err) {
            console.error("[ContextCache] appendMessages error:", err);
        }
    }

    /**
     * Seed the cache from a raw DB messages array (used on cache miss).
     * Takes the last maxMessages entries from the DB list.
     */
    async seedFromHistory(
        chatId: string,
        rawMessages: Array<{ sender: string; content: string }>,
    ): Promise<ContextMessage[]> {
        const normalized: ContextMessage[] = rawMessages
            .filter((m) => m.sender === "user" || m.sender === "bot" || m.sender === "assistant")
            .map((m) => ({
                role: (m.sender === "user" ? "user" : "assistant") as "user" | "assistant",
                content: m.content,
            }));

        // Enforce alternating roles starting with user (same logic as gateway)
        const deduped: ContextMessage[] = [];
        for (const msg of normalized) {
            if (deduped.length === 0 && msg.role !== "user") continue;
            if (deduped.length > 0 && deduped[deduped.length - 1].role === msg.role) {
                deduped[deduped.length - 1].content += "\n" + msg.content;
            } else {
                deduped.push(msg);
            }
        }

        // Only keep the last window of messages
        const windowed = deduped.slice(-this.maxMessages);

        // Write to Redis
        try {
            const k = this.key(chatId);
            await this.redis.del(k);
            if (windowed.length > 0) {
                const pipeline = this.redis.pipeline();
                for (const msg of windowed) {
                    pipeline.rpush(k, JSON.stringify(msg));
                }
                pipeline.expire(k, this.ttlSeconds);
                await pipeline.exec();
            }
        } catch (err) {
            console.error("[ContextCache] seedFromHistory error:", err);
        }

        return windowed;
    }

    /**
     * Remove the cache entry for a deleted session.
     */
    async invalidate(chatId: string): Promise<void> {
        try {
            await this.redis.del(this.key(chatId));
        } catch (err) {
            console.error("[ContextCache] invalidate error:", err);
        }
    }
}
