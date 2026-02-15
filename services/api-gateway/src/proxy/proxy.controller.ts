import { Controller, All, Req, Res, UseGuards, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { ProxyService } from './proxy.service';

@Controller('api/chats')
@UseGuards(AuthGuard('jwt'))
export class ProxyController {
    constructor(private readonly proxyService: ProxyService) { }

    @All('*')
    async handleRequest(@Req() req: Request, @Res() res: Response) {
        // The path here includes /api/chats because of the controller prefix.
        // However, the Chat Service expects /api/chats/* as well, so we preserve the path.
        // req.url in Express is relative to the router path if mounted, but here it's full path relative to controller?
        // Let's verify: In NestJS handles, req.url is the full original URL (e.g., /api/chats/123).
        // The previous implementation used pathRewrite: '^/api/chats': '/api/chats', meaning it kept the prefix.

        // We want to forward /api/chats/123 -> http://chat-service:3001/api/chats/123
        // So we just use req.originalUrl (or req.url)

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
