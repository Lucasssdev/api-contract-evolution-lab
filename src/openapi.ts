import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_VERSION } from './api-version';
import { StrictBodyValidationPipe } from './strict-body.pipe';

/**
 * Configuração compartilhada entre o servidor (main.ts) e o gerador de
 * contrato (generate-contract.ts), para que o contrato salvo em contracts/
 * seja idêntico ao exposto pela aplicação em execução.
 */
export function configureApp(app: INestApplication): void {
  // ValidationPipe global: valida os DTOs em toda requisição.
  // whitelist remove campos não declarados; transform converte tipos
  // primitivos (ex.: ":id" da URL em número).
  app.useGlobalPipes(
    new StrictBodyValidationPipe({ whitelist: true, transform: true }),
  );
}

export function buildOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('TCC API — Produtos e Pedidos')
    .setDescription(
      'API REST experimental para estudo de mudanças contratuais e breaking changes',
    )
    .setVersion(API_VERSION)
    .build();
  return SwaggerModule.createDocument(app, config);
}
