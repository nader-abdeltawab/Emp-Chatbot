import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.use(helmet());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  // Global prefix is optional, but if we do 'api/chats' in controller, we might not need it global if auth is '/auth'.
  // However, usually API Gateways might have a global prefix. Detailed plan didn't specify, but standard is usually no prefix or /api.
  // Given AuthController is at 'auth', let's keep it root level to match previous express: /auth/login.

  await app.listen(3000);
}
bootstrap();
