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

    async proxyRequest(method: string, url: string, data?: any, headers?: any) {
        const chatServiceUrl = this.configService.get<string>('CHAT_SERVICE_URL') || 'http://localhost:3001';
        const targetUrl = `${chatServiceUrl}${url}`;

        const config: AxiosRequestConfig = {
            method,
            url: targetUrl,
            data,
            headers: { ...headers, host: undefined }, // Remove host header to avoid conflicts
        };

        const response$ = this.httpService.request(config).pipe(
            catchError((e) => {
                const status = e.response?.status || 500;
                const data = e.response?.data || { message: 'Proxy Error' };
                throw new HttpException(data, status);
            }),
        );

        const response = await firstValueFrom(response$);
        return response.data;
    }
}
