import { NestFactory } from '@nestjs/core';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './openapi';
import { CONTRACT_NAME } from './api-version';

/**
 * Gera o contrato OpenAPI da versão atual SEM subir o servidor HTTP:
 * instancia a aplicação, monta o documento e grava contracts/<versão>.json.
 * Uso: npm run contract
 */
async function generate() {
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  const document = buildOpenApiDocument(app);

  const outDir = join(process.cwd(), 'contracts');
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, `${CONTRACT_NAME}.json`);
  writeFileSync(outFile, JSON.stringify(document, null, 2), 'utf-8');

  console.log(`Contrato OpenAPI ${CONTRACT_NAME} gravado em ${outFile}`);
  await app.close();
}

generate();
