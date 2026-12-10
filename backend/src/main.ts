import './config/load-env';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(
    helmet({
      contentSecurityPolicy: false, // API-only; SPA serves its own CSP
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Local Vite is often opened as 127.0.0.1 while env historically listed localhost —
  // browsers treat those as different Origins. Keep an explicit allowlist (never '*')
  // when credentials are enabled.
  const defaultLocalOrigins = [
    'http://127.0.0.1:5173',
    'http://localhost:5173',
  ];
  const envOrigins = (
    process.env.CORS_ORIGINS ??
    process.env.FRONTEND_URL ??
    ''
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const corsOrigins = [...new Set([...defaultLocalOrigins, ...envOrigins])];

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
    ],
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('ChainVerify API')
    .setDescription(
      'Phase 4 — auth, wallets, participants directory, products, transfers, verification, tx monitor',
    )
    .setVersion('0.4.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`ChainVerify API listening on http://127.0.0.1:${port}/api/v1`);
  // eslint-disable-next-line no-console
  console.log(`Swagger UI: http://127.0.0.1:${port}/api/docs`);
}
bootstrap();
