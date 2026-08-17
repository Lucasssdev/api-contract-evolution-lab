import { NestFactory } from '@nestjs/core';
import { writeFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './openapi';
import { CONTRACT_NAME } from './api-version';

/**
 * Gera o contrato OpenAPI da versão atual SEM subir o servidor HTTP:
 * instancia a aplicação, monta o documento e grava o arquivo no diretório
 * configurado por EXPERIMENT_OUTPUT_DIR (padrão: .local-results/).
 * Uso: npm run contract
 */
async function generate() {
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  const document = buildOpenApiDocument(app);

  const outputRoot = resolve(
    process.env.EXPERIMENT_OUTPUT_DIR ?? '.local-results',
  );
  const outDir = join(outputRoot, 'contracts');
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, `${CONTRACT_NAME}.json`);
  writeFileSync(outFile, JSON.stringify(document, null, 2), 'utf-8');

  console.log(`Contrato OpenAPI ${CONTRACT_NAME} gravado em ${outFile}`);
  await app.close();
}

void generate();
