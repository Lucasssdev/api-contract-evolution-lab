# API Contract Evolution Lab

Experimento de TCC sobre mudanças contratuais e *breaking changes* em APIs REST. Cinco versões de uma API NestJS foram avaliadas com comparação de contratos OpenAPI, testes baseados em especificação e um cliente legado congelado na v1.

## Onde começar

- [RESULTS.md](RESULTS.md): interpretação dos resultados e conclusão do experimento.
- [reports/consolidacao.md](reports/consolidacao.md): tabelas consolidadas geradas a partir dos dados brutos.
- A seção [Como ler os resultados gerados](#como-ler-os-resultados-gerados) explica cada arquivo produzido.

## Versões avaliadas

| Branch | Versão | Mudanças principais |
|---|---:|---|
| `v1-baseline` | v1 | Linha de base |
| `v2-compat` | v2 | Campos, parâmetro e endpoints opcionais |
| `v3-breaking-types` | v3 | `price` → `unitPrice`; `stock` muda de tipo |
| `v4-breaking-params` | v4 | `category` obrigatório; `status` removido |
| `v5-breaking-structure` | v5 | Envelope `{ data }`; operação DELETE removida |
| `main` | v5 | Versão final, documentação e resultados oficiais |

## Como ler os resultados gerados

Tudo o que foi produzido na execução original está versionado no repositório. As evidências estão separadas de acordo com a etapa do experimento.

### 1. Contratos OpenAPI — `contracts/`

Cada arquivo contém o contrato publicado por uma versão da API: endpoints, parâmetros, corpos de requisição e schemas de resposta.

| Arquivo | Conteúdo |
|---|---|
| [contracts/v1.json](contracts/v1.json) | Contrato da linha de base esperada pelo cliente original |
| [contracts/v2.json](contracts/v2.json) | Campos e parâmetro opcionais e dois endpoints novos |
| [contracts/v3.json](contracts/v3.json) | `price` passa a `unitPrice` e `stock` passa de número para texto |
| [contracts/v4.json](contracts/v4.json) | `category` passa a obrigatório e `status` é removido das respostas |
| [contracts/v5.json](contracts/v5.json) | Respostas de pedido recebem `{ data }` e `DELETE /orders/:id` é removido |

Esses contratos são as entradas usadas pelo oasdiff e pelo Schemathesis.

### 2. Comparações do oasdiff — `reports/oasdiff/`

Para cada transição existem dois arquivos:

- `vN-vM.txt`: saída de `oasdiff breaking`, contendo apenas incompatibilidades;
- `vN-vM-changelog.txt`: saída de `oasdiff changelog`, contendo todas as diferenças, inclusive as compatíveis.

| Transição | Breaking changes | Changelog | Resultado principal |
|---|---|---|---|
| v1 → v2 | [v1-v2.txt](reports/oasdiff/v1-v2.txt) | [v1-v2-changelog.txt](reports/oasdiff/v1-v2-changelog.txt) | Nenhuma quebra; somente adições compatíveis |
| v2 → v3 | [v2-v3.txt](reports/oasdiff/v2-v3.txt) | [v2-v3-changelog.txt](reports/oasdiff/v2-v3-changelog.txt) | 11 erros e 2 avisos ligados a nome e tipo |
| v3 → v4 | [v3-v4.txt](reports/oasdiff/v3-v4.txt) | [v3-v4-changelog.txt](reports/oasdiff/v3-v4-changelog.txt) | 7 erros e 1 aviso ligados a obrigatoriedade e remoção |
| v4 → v5 | [v4-v5.txt](reports/oasdiff/v4-v5.txt) | [v4-v5-changelog.txt](reports/oasdiff/v4-v5-changelog.txt) | 13 erros ligados ao envelope e à operação removida |
| v1 → v5 | [v1-v5.txt](reports/oasdiff/v1-v5.txt) | [v1-v5-changelog.txt](reports/oasdiff/v1-v5-changelog.txt) | Efeito acumulado entre os extremos do experimento |

Nos arquivos de *breaking changes*, cada linha iniciada por `error` representa uma incompatibilidade detectada antes da execução da nova versão.

### 3. Relatórios do Schemathesis — `reports/schemathesis/`

Cada arquivo registra o teste da implementação contra o contrato da própria versão.

| Arquivo | Conteúdo |
|---|---|
| [reports/schemathesis/v1.txt](reports/schemathesis/v1.txt) | Implementação v1 testada contra o contrato v1 |
| [reports/schemathesis/v2.txt](reports/schemathesis/v2.txt) | Implementação v2 testada contra o contrato v2 |
| [reports/schemathesis/v3.txt](reports/schemathesis/v3.txt) | Implementação v3 testada contra o contrato v3 |
| [reports/schemathesis/v4.txt](reports/schemathesis/v4.txt) | Implementação v4 testada contra o contrato v4 |
| [reports/schemathesis/v5.txt](reports/schemathesis/v5.txt) | Implementação v5 testada contra o contrato v5 |

O Schemathesis mede conformidade dentro de uma versão; ele não compara versões. Os relatórios registram um ruído sistemático em **Unsupported methods**: o método `TRACE`, não declarado, recebeu `404` em vez de `405`. Como isso ocorreu de forma constante, foi separado das falhas relacionadas às mudanças planejadas.

### 4. Logs do cliente experimental — `client/logs/`

O cliente foi construído para a v1 e nunca foi atualizado. Cada log contém os mesmos dez casos executados contra uma versão.

| Arquivo | Resultado resumido |
|---|---|
| [client/logs/v1.json](client/logs/v1.json) | Linha de base: 10/10 casos aprovados |
| [client/logs/v2.json](client/logs/v2.json) | Mudanças compatíveis: 10/10 casos aprovados |
| [client/logs/v3.json](client/logs/v3.json) | Primeiras incompatibilidades: 5/10 casos aprovados |
| [client/logs/v4.json](client/logs/v4.json) | Ampliação das incompatibilidades: 1/10 caso aprovado |
| [client/logs/v5.json](client/logs/v5.json) | Ruptura acumulada: 0/10 casos aprovados |

Campos importantes de cada log:

| Campo | Significado |
|---|---|
| `passed` | quantidade de casos que mantiveram status e estrutura compatíveis com a v1 |
| `receivedStatus` | código HTTP recebido; `null` indica falha no setup anterior |
| `failures` | diferenças de status, campos ausentes, tipos alterados ou erros de setup |

Interpretação:

- `passed: false` com status `4xx`: falha explícita;
- `passed: false` com status `2xx`: falha silenciosa, pois a resposta aparenta sucesso;
- `receivedStatus: null`: falha em cascata.

### 5. Consolidação — `reports/consolidacao.md`

[reports/consolidacao.md](reports/consolidacao.md) é gerado por `scripts/consolidate.py` e cruza:

- contagens e categorias do oasdiff;
- resultado dos dez casos do cliente;
- falhas não sistemáticas do Schemathesis.

Use a consolidação para conferir números e matrizes. Use [RESULTS.md](RESULTS.md) para entender a discussão, as consequências práticas e a conclusão.

## Ordem recomendada de leitura

1. **v1:** confira o contrato inicial, o relatório do Schemathesis e o cliente com 10/10.
2. **v2:** leia `v1-v2.txt`, o contrato v2 e o log v2; as mudanças compatíveis mantêm 10/10.
3. **v3:** relacione `v2-v3.txt` ao log v3; nome e tipo incompatíveis reduzem o cliente para 5/10.
4. **v4:** relacione `v3-v4.txt` ao log v4; obrigatoriedade e remoção reduzem o cliente para 1/10.
5. **v5:** relacione `v4-v5.txt` ao log v5; envelope e operação removida reduzem o cliente para 0/10.
6. Leia [reports/consolidacao.md](reports/consolidacao.md) e depois [RESULTS.md](RESULTS.md).

## Executar a API

Requisito: Node.js 20 ou superior.

```bash
npm ci
git switch v5-breaking-structure
npm run start:dev
```

Na v5:

- API: `http://localhost:3005`
- Swagger UI: `http://localhost:3005/api`

Cada branch usa uma porta correspondente: v1 em `3001`, v2 em `3002` e assim por diante.

## Reproduzir sem alterar os resultados oficiais

Requisitos adicionais:

- Git Bash no Windows;
- [oasdiff 1.23.0](https://github.com/Tufin/oasdiff/releases/tag/v1.23.0) no `PATH` ou em `OASDIFF_BIN`;
- Schemathesis 4.23.0:

```bash
python -m pip install "schemathesis==4.23.0"
```

Execute as versões em ordem:

```bash
git switch v1-baseline
bash scripts/measure.sh v1 3001

git switch v2-compat
bash scripts/measure.sh v2 3002 v1

git switch v3-breaking-types
bash scripts/measure.sh v3 3003 v2

git switch v4-breaking-params
bash scripts/measure.sh v4 3004 v3

git switch v5-breaking-structure
bash scripts/measure.sh v5 3005 v4
python scripts/consolidate.py
```

A reprodução é gravada em `.local-results/`, ignorado pelo Git. Os resultados oficiais em `contracts/`, `reports/` e `client/logs/` não são sobrescritos.

Para usar outro destino:

```bash
EXPERIMENT_OUTPUT_DIR="/c/caminho/minha-execucao" \
bash scripts/measure.sh v2 3002 v1
```

## Verificação do projeto

```bash
npm run check
```

Esse comando executa lint, verificação de formatação, teste e2e e build. A API usa armazenamento em memória e não depende de banco de dados.

## Estrutura

```text
client/             cliente experimental e logs oficiais
contracts/          contratos OpenAPI oficiais de v1 a v5
reports/            relatórios oficiais e consolidação
RESULTS.md          análise e conclusão do experimento
scripts/            medição e consolidação
src/                implementação da API
test/               teste de integração
```

Projeto acadêmico de Lucas Lemos Farah. Licenciado sob a [licença MIT](LICENSE).
