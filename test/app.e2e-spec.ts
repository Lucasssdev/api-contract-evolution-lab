import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/openapi';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('GET /products retorna a coleção inicial', async () => {
    const response = await request(app.getHttpServer())
      .get('/products')
      .expect(200);

    const body: unknown = response.body;
    expect(Array.isArray(body)).toBe(true);
    if (!Array.isArray(body)) {
      throw new Error('GET /products não retornou um array');
    }

    const products: unknown[] = body;
    expect(products).toHaveLength(3);

    const firstProduct = products[0];
    if (typeof firstProduct !== 'object' || firstProduct === null) {
      throw new Error('Primeiro produto não é um objeto');
    }

    const product = firstProduct as Record<string, unknown>;
    expect(product.id).toBe(1);
    expect(typeof product.name).toBe('string');
  });

  afterEach(async () => {
    await app.close();
  });
});
