# Consolidação do experimento — mudanças contratuais × breaking changes

Gerado por `scripts/consolidate.py` a partir dos artefatos em `contracts/`, `reports/` e `client/logs/`.

## 1. Visão geral por transição de versão

| Transição | oasdiff breaking (errors) | oasdiff (warnings) | Cliente v1 (casos ok) | Schemathesis (falhas não sistemáticas) |
|---|---|---|---|---|
| v1 → v2 | 0 | 0 | 10/10 | nenhuma |
| v2 → v3 | 11 | 2 | 5/10 | nenhuma |
| v3 → v4 | 7 | 1 | 1/10 | nenhuma |
| v4 → v5 | 13 | 0 | 0/10 | nenhuma |
| **v1 → v5 (acumulado)** | **26** | **3** | 0/10 | — |

Linha de base: cliente contra a própria v1 = 10/10.

Ruído sistemático (constante, excluído da tabela): método TRACE não declarado responde 404 em vez de 405 (comportamento padrão do NestJS; uma ocorrência por caminho — 4 caminhos na v1, 6 a partir da v2).

## 2. Matriz do cliente experimental (payloads congelados na v1)

| Caso | v1 | v2 | v3 | v4 | v5 |
|---|---|---|---|---|---|
| Listar produtos | passou | passou | silenciosa (200) | silenciosa (200) | silenciosa (200) |
| Buscar produto por id | passou | passou | silenciosa (200) | silenciosa (200) | silenciosa (200) |
| Criar produto (payload v1) | passou | passou | rejeitada (400) | rejeitada (400) | rejeitada (400) |
| Atualizar produto (payload v1) | passou | passou | cascata | cascata | cascata |
| Remover produto | passou | passou | cascata | cascata | cascata |
| Listar pedidos | passou | passou | passou | silenciosa (200) | silenciosa (200) |
| Buscar pedido por id | passou | passou | passou | silenciosa (200) | silenciosa (200) |
| Criar pedido (payload v1) | passou | passou | passou | silenciosa (201) | silenciosa (201) |
| Atualizar pedido (payload v1) | passou | passou | passou | silenciosa (200) | cascata |
| Remover pedido | passou | passou | passou | passou | cascata |

Legenda: **passou** = status e estrutura conforme a v1; **rejeitada (4xx)** = ruptura explícita; **silenciosa (2xx)** = status de sucesso com estrutura incompatível; **cascata** = o setup do caso falhou antes da chamada medida.

## 3. Cruzamento: mudança planejada × três fontes de evidência

| Versão | Mudança contratual | Classificação | oasdiff | Efeito no cliente v1 | Schemathesis |
|---|---|---|---|---|---|
| v2 | Campo opcional description em Product | Compatível | nenhum (changelog: response-optional-property-added / new-optional-request-property) | sem efeito — 10/10 | sem falhas novas |
| v2 | Campo opcional category em Product + query ?category= | Compatível | nenhum (changelog: new-optional-request-parameter) | sem efeito — 10/10 | sem falhas novas |
| v2 | Novo endpoint GET /products/:id/orders | Compatível | nenhum (changelog: endpoint-added) | sem efeito | sem falhas novas |
| v2 | Novo endpoint POST /orders/bulk | Compatível | nenhum (changelog: endpoint-added) | sem efeito | sem falhas novas |
| v3 | Renomeação price → unitPrice | Incompatível | new-required-request-property + response-required-property-removed | GET 200 porém sem price (silenciosa); POST 400; PUT/DELETE em cascata | conforme o próprio contrato v3 |
| v3 | stock: number → string | Incompatível | request-property-type-changed + response-property-type-changed | GET 200 porém stock string (silenciosa); contribui para o 400 do POST | conforme o próprio contrato v3 |
| v4 | category obrigatório no POST /products | Incompatível | request-property-became-required | POST /products 400 (motivo adicional ao da v3) | conforme o próprio contrato v4 |
| v4 | Remoção do campo status da resposta de Order | Incompatível | response-required-property-removed (×6 operações) | GET/POST/PUT de Order: 200/201 porém sem status (todas silenciosas) | conforme o próprio contrato v4 |
| v5 | Envelope { data } nas respostas de Order | Incompatível | response-body-type-changed + response-required-property-removed | 200/201 porém campos fora do lugar (silenciosa); setups em cascata | conforme o próprio contrato v5 |
| v5 | Remoção do DELETE /orders/:id | Incompatível | api-removed-without-deprecation | não exercitado diretamente: o setup do caso já falha no envelope (cascata) | conforme o próprio contrato v5 |

## 4. Síntese quantitativa

- Falhas do cliente ao longo de v2–v5: 13 silenciosas (2xx), 3 rejeições explícitas (4xx), 8 em cascata.
- Trajetória do cliente: 10/10 → 10/10 → 5/10 → 1/10 → 0/10.
- Todas as mudanças planejadas como incompatíveis foram detectadas antecipadamente pelo oasdiff no nível de contrato (categorias de erro na Seção 3 acima); nenhuma mudança compatível da v2 gerou erro ou falha.
- O acumulado v1→v5 (26 errors) é menor que a soma das transições (31 errors) porque estados intermediários colapsam no diff direto — p.ex., endpoints criados após a v1 não aparecem, e mudanças sobrepostas ao mesmo campo contam uma única vez.
- O Schemathesis não acusa a quebra ENTRE versões (cada versão é conforme ao próprio contrato); seu papel no experimento foi garantir que o contrato publicado é fiel à implementação — pré-condição para que o diff contratual (oasdiff) e o impacto no cliente sejam atribuíveis às mudanças planejadas, além de ter revelado, na fase de construção, não-conformidades reais (null em opcionais, faixa de productId, status apagado por PUT parcial).
