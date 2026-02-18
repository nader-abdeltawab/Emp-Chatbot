import { Controller, All, Req, Res, UseGuards, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { ProxyService } from './proxy.service';

@Controller()
@UseGuards(AuthGuard('jwt'))
export class ProxyController {
    constructor(private readonly proxyService: ProxyService) { }

    @All(['chat', 'chat/*', 'metrics', 'metrics/*'])
    async handleRequest(@Req() req: Request, @Res() res: Response) {
        try {
            const responseData = await this.proxyService.proxyRequest(
                req.method,
                req.originalUrl, // This should capture /123 if controller is api/chats... wait.
                // If controller is 'api/chats', req.url might be just '/123'. 
                // Let's rely on req.originalUrl to be safe, but we need to strip nothing if chat service logic expects /api/chats

                req.body,
                req.headers
            );
            res.status(200).json(responseData);
        } catch (error: any) {
            if (error instanceof HttpException) {
                res.status(error.getStatus()).json(error.getResponse());
            } else {
                res.status(500).json({ message: 'Internal Server Error' });
            }
        }
    }
}
