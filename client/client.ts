/**
 * CLIENTE EXPERIMENTAL — regra do experimento: este arquivo representa um
 * consumidor integrado à v1 da API e NUNCA é atualizado nas versões
 * seguintes. Os payloads e as expectativas abaixo refletem exclusivamente
 * o contrato da v1.
 *
 * Uso:  BASE_URL=http://localhost:300N V_LABEL=vN npx ts-node client/client.ts
 * Saída: <EXPERIMENT_OUTPUT_DIR>/client/logs/<V_LABEL>.json e resumo no
 * console. O destino padrão é .local-results/.
 *
 * Cada caso roda isolado: registra o resultado e segue para o próximo,
 * mesmo em caso de falha. Além do status HTTP, valida a ESTRUTURA da
 * resposta (presença e tipo dos campos prometidos pela v1), para capturar
 * quebras silenciosas em que o status continua 2xx.
 */
import { writeFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3001';
const V_LABEL = process.env.V_LABEL ?? 'v1';
const OUTPUT_ROOT = resolve(
  process.env.EXPERIMENT_OUTPUT_DIR ?? '.local-results',
);

// ---------- validação estrutural (expectativas da v1) ----------

type FieldSpec = Record<string, 'number' | 'string'>;

const PRODUCT_V1: FieldSpec = {
  id: 'number',
  name: 'string',
  price: 'number',
  stock: 'number',
};

const ORDER_V1: FieldSpec = {
  id: 'number',
  productId: 'number',
  quantity: 'number',
  status: 'string',
};

/** Confere presença e tipo de cada campo prometido pela v1. */
function checkShape(obj: unknown, spec: FieldSpec, label: string): string[] {
  const problems: string[] = [];
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    return [`${label}: resposta não é um objeto`];
  }
  const record = obj as Record<string, unknown>;
  for (const [field, expectedType] of Object.entries(spec)) {
    if (!(field in record)) {
      problems.push(`${label}: campo ausente '${field}'`);
    } else if (typeof record[field] !== expectedType) {
      problems.push(
        `${label}: campo '${field}' esperava tipo ${expectedType}, veio ${typeof record[field]}`,
      );
    }
  }
  return problems;
}

function checkArrayShape(
  body: unknown,
  spec: FieldSpec,
  label: string,
): string[] {
  if (!Array.isArray(body)) return [`${label}: resposta não é um array`];
  if (body.length === 0) return [];
  return checkShape(body[0], spec, `${label}[0]`);
}

// ---------- infraestrutura de execução ----------

interface CaseResult {
  version: string;
  name: string;
  method: string;
  endpoint: string;
  expectedStatus: number;
  receivedStatus: number | null;
  passed: boolean;
  failures: string[];
}

interface TestCase {
  name: string;
  method: string;
  /** Monta a URL do caso; pode usar o recurso criado pelo setup. */
  endpoint: (setupId: number | null) => string;
  body?: unknown;
  expectedStatus: number;
  /** Cria o recurso que o caso precisa (payload v1); retorna o id. */
  setup?: () => Promise<number>;
  validateBody?: (body: unknown) => string[];
}

async function http(method: string, path: string, body?: unknown) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  return { status: res.status, body: parsed };
}

/** Setups reutilizáveis — sempre com payloads da v1. */
async function createProductV1(): Promise<number> {
  const res = await http('POST', '/products', {
    name: 'Produto do cliente v1',
    price: 10.5,
    stock: 3,
  });
  const id = (res.body as { id?: number } | null)?.id;
  if (res.status !== 201 || typeof id !== 'number') {
    throw new Error(`setup POST /products falhou (status ${res.status})`);
  }
  return id;
}

async function createOrderV1(): Promise<number> {
  const res = await http('POST', '/orders', { productId: 1, quantity: 2 });
  const id = (res.body as { id?: number } | null)?.id;
  if (res.status !== 201 || typeof id !== 'number') {
    throw new Error(`setup POST /orders falhou (status ${res.status})`);
  }
  return id;
}

// ---------- os 10 casos fixos da v1 ----------

const CASES: TestCase[] = [
  {
    name: 'Listar produtos',
    method: 'GET',
    endpoint: () => '/products',
    expectedStatus: 200,
    validateBody: (b) => checkArrayShape(b, PRODUCT_V1, 'Product'),
  },
  {
    name: 'Buscar produto por id',
    method: 'GET',
    endpoint: () => '/products/1',
    expectedStatus: 200,
    validateBody: (b) => checkShape(b, PRODUCT_V1, 'Product'),
  },
  {
    name: 'Criar produto (payload v1)',
    method: 'POST',
    endpoint: () => '/products',
    body: { name: 'Cadeira gamer', price: 899.9, stock: 7 },
    expectedStatus: 201,
    validateBody: (b) => checkShape(b, PRODUCT_V1, 'Product'),
  },
  {
    name: 'Atualizar produto (payload v1)',
    method: 'PUT',
    endpoint: (id) => `/products/${id}`,
    body: { price: 799.9 },
    expectedStatus: 200,
    setup: createProductV1,
    validateBody: (b) => checkShape(b, PRODUCT_V1, 'Product'),
  },
  {
    name: 'Remover produto',
    method: 'DELETE',
    endpoint: (id) => `/products/${id}`,
    expectedStatus: 204,
    setup: createProductV1,
  },
  {
    name: 'Listar pedidos',
    method: 'GET',
    endpoint: () => '/orders',
    expectedStatus: 200,
    validateBody: (b) => checkArrayShape(b, ORDER_V1, 'Order'),
  },
  {
    name: 'Buscar pedido por id',
    method: 'GET',
    endpoint: () => '/orders/1',
    expectedStatus: 200,
    validateBody: (b) => checkShape(b, ORDER_V1, 'Order'),
  },
  {
    name: 'Criar pedido (payload v1)',
    method: 'POST',
    endpoint: () => '/orders',
    body: { productId: 1, quantity: 2 },
    expectedStatus: 201,
    validateBody: (b) => checkShape(b, ORDER_V1, 'Order'),
  },
  {
    name: 'Atualizar pedido (payload v1)',
    method: 'PUT',
    endpoint: (id) => `/orders/${id}`,
    body: { status: 'shipped' },
    expectedStatus: 200,
    setup: createOrderV1,
    validateBody: (b) => checkShape(b, ORDER_V1, 'Order'),
  },
  {
    name: 'Remover pedido',
    method: 'DELETE',
    endpoint: (id) => `/orders/${id}`,
    expectedStatus: 204,
    setup: createOrderV1,
  },
];

// ---------- execução ----------

async function run() {
  const results: CaseResult[] = [];

  for (const tc of CASES) {
    const failures: string[] = [];
    let receivedStatus: number | null = null;
    let endpoint = '';

    try {
      let setupId: number | null = null;
      if (tc.setup) {
        setupId = await tc.setup();
      }
      endpoint = tc.endpoint(setupId);

      const res = await http(tc.method, endpoint, tc.body);
      receivedStatus = res.status;

      if (res.status !== tc.expectedStatus) {
        failures.push(
          `status esperado ${tc.expectedStatus}, recebido ${res.status}` +
            (res.status >= 400 ? ` — corpo: ${JSON.stringify(res.body)}` : ''),
        );
      }
      if (tc.validateBody && res.status < 400) {
        failures.push(...tc.validateBody(res.body));
      }
    } catch (err) {
      endpoint = endpoint || tc.endpoint(null);
      failures.push(`erro de execução: ${(err as Error).message}`);
    }

    results.push({
      version: V_LABEL,
      name: tc.name,
      method: tc.method,
      endpoint,
      expectedStatus: tc.expectedStatus,
      receivedStatus,
      passed: failures.length === 0,
      failures,
    });
  }

  const passed = results.filter((r) => r.passed).length;
  const summary = {
    version: V_LABEL,
    baseUrl: BASE_URL,
    executedAt: new Date().toISOString(),
    total: results.length,
    passed,
    failed: results.length - passed,
    results,
  };

  const outDir = join(OUTPUT_ROOT, 'client', 'logs');
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, `${V_LABEL}.json`);
  writeFileSync(outFile, JSON.stringify(summary, null, 2), 'utf-8');

  console.log(`\n=== Cliente v1 contra ${V_LABEL} (${BASE_URL}) ===`);
  for (const r of results) {
    const mark = r.passed ? 'PASSOU' : 'FALHOU';
    console.log(`[${mark}] ${r.method} ${r.endpoint} — ${r.name}`);
    for (const f of r.failures) console.log(`         ${f}`);
  }
  console.log(`\n${passed}/${results.length} casos passaram. Log: ${outFile}`);
}

void run();
