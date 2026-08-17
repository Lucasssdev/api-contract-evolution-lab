import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './openapi';
import { DEFAULT_PORT } from './api-version';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  // Swagger UI disponível em http://localhost:<porta>/api
  const document = buildOpenApiDocument(app);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? DEFAULT_PORT;
  await app.listen(port);
  console.log(
    `API disponível em http://localhost:${port} (Swagger UI em /api)`,
  );
}
void bootstrap();
