import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AxiosRequestConfig } from 'axios';
import { firstValueFrom, catchError } from 'rxjs';

@Injectable()
export class ProxyService {
    constructor(
        private httpService: HttpService,
        private configService: ConfigService,
    ) { }

    async proxyRequest(method: string, path: string, data?: any, headers?: any) {
        // Determine target service from path
        let targetServiceUrl: string;
        let cleanPath = path;

        if (path.startsWith('/api/chat')) {
            targetServiceUrl = this.configService.get<string>('CHAT_SERVICE_URL') || 'http://localhost:3001';
        } else if (path.startsWith('/api/metrics')) {
            targetServiceUrl = this.configService.get<string>('METRICS_SERVICE_URL') || 'http://localhost:3002';
        } else {
            console.error(`[ProxyService] Unrecognized path: ${path}`);
            throw new HttpException('Service not found', 404);
        }

        const targetUrl = `${targetServiceUrl}${cleanPath}`;
        console.log(`[ProxyService] Forwarding ${method} to ${targetUrl}`);

        const config: AxiosRequestConfig = {
            method,
            url: targetUrl,
            data,
            headers: {
                ...headers,
                host: undefined,
                'content-length': undefined
            },
        };

        const response$ = this.httpService.request(config).pipe(
            catchError((e) => {
                console.error(`[ProxyService] Error forwarding to ${targetUrl}:`, e.message);
                if (e.response) {
                    console.error(`[ProxyService] Upstream response:`, JSON.stringify(e.response.data));
                }
                const status = e.response?.status || 500;
                const data = e.response?.data || { message: 'Proxy Error', error: e.message };
                throw new HttpException(data, status);
            }),
        );

        const response = await firstValueFrom(response$);
        return { status: response.status, data: response.data };
    }
}
