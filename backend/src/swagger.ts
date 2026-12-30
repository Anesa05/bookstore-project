import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Interactive API docs at /api/docs, generated from the controllers and DTOs. */
export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Bookstore API')
    .setDescription(
      'Log in with POST /api/auth/login, then paste the accessToken under "Authorize".',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();
  SwaggerModule.setup('api/docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
