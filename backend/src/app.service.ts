import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'ChainVerify API',
      phase: 2,
      docs: '/api/docs',
      health: '/api/v1/health',
    };
  }
}
