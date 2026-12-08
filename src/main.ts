import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import session from 'express-session';
import { AppModule } from './app.module.js';
import { TypeOrmSessionStore } from './auth/session.store.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const sessionStore = app.get(TypeOrmSessionStore);

  const isProd = configService.get<string>('NODE_ENV') === 'production';
  const port = configService.get<number>('PORT') ?? 3000;

  if (isProd) {
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
  }

  app.enableCors({
    origin:
      configService.get<string>('FRONTEND_URL') || 'http://localhost:3001',
    credentials: true,
  });

  app.use(
    session({
      name: 'sid',
      secret: configService.getOrThrow<string>('SESSION_SECRET'),
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Support Ticket Management System API')
    .setDescription(
      [
        'REST API for the Support Ticket Management System with session-based authentication and role-based authorization (`USER` and `ADMIN`).',
        '',
        '**Authentication:** Register (`POST /auth/register`) or log in (`POST /auth/login`) to receive an `HttpOnly` `sid` session cookie.',
        '**Ticket Statuses:** `Open`, `In Progress`, `Resolved`.',
        '**OpenAPI JSON:** Available at `/api/docs/json` (and `/api/docs-json`).',
      ].join('\n'),
    )
    .setVersion('1.0')
    .setExternalDoc('OpenAPI JSON Specification', '/api/docs/json')
    .addServer(`http://localhost:${port}`, 'Local Server')
    .addTag('App', 'Health check')
    .addTag('Auth', 'Session registration, login, and logout')
    .addTag('Users', 'Admin user management')
    .addTag('Tickets', 'User and admin support ticket dashboard endpoints')
    .addCookieAuth('sid', {
      type: 'apiKey',
      in: 'cookie',
      name: 'sid',
      description: 'Session cookie set automatically by /auth/register or /auth/login',
    })
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'Support Ticket Management System - Swagger UI',
    jsonDocumentUrl: 'api/docs/json',
    yamlDocumentUrl: 'api/docs/yaml',
    swaggerUrl: '/api/docs/json',
    explorer: true,
    swaggerOptions: {
      withCredentials: true,
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      filter: true,
      defaultModelsExpandDepth: 1,
      defaultModelExpandDepth: 1,
    },
  });

  app.getHttpAdapter().get('/api/docs-json', (_req, res) => {
    res.type('application/json').send(JSON.stringify(document));
  });

  await app.listen(port);
}

await bootstrap();
