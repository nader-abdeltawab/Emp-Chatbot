import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ProxyService } from './proxy.service';
import { ProxyController } from './proxy.controller';

@Module({
  imports: [HttpModule, ConfigModule],
  providers: [ProxyService],
  controllers: [ProxyController]
})
export class ProxyModule { }
