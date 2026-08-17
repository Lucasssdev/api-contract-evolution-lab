# -*- coding: utf-8 -*-
"""
Consolidação do experimento: cruza as três fontes de evidência
(oasdiff × Schemathesis × cliente experimental) e gera a consolidação no
diretório configurado por EXPERIMENT_OUTPUT_DIR (padrão: .local-results/).

Uso: python scripts/consolidate.py  (a partir da raiz tcc-api/)
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_ROOT = Path(
    os.environ.get('EXPERIMENT_OUTPUT_DIR', ROOT / '.local-results')
).resolve()
VERSIONS = ['v1', 'v2', 'v3', 'v4', 'v5']
TRANSITIONS = [('v1', 'v2'), ('v2', 'v3'), ('v3', 'v4'), ('v4', 'v5')]


def read(path: Path) -> str:
    return path.read_text(encoding='utf-8')


# ---------- fonte 1: oasdiff ----------

def oasdiff_counts(name: str):
    txt = read(DATA_ROOT / 'reports' / 'oasdiff' / f'{name}.txt')
    if 'No breaking changes' in txt:
        return 0, 0, []
    errors = re.findall(r'^error\t\[([a-z-]+)\]', txt, re.M)
    warnings = re.findall(r'^warning\t\[([a-z-]+)\]', txt, re.M)
    return len(errors), len(warnings), sorted(set(errors + warnings))


# ---------- fonte 2: Schemathesis ----------

def schemathesis_failures(version: str):
    txt = read(DATA_ROOT / 'reports' / 'schemathesis' / f'{version}.txt')
    m = re.search(r'Failures:\n((?:\s+❌ .+\n)+)', txt)
    if not m:
        return {}
    out = {}
    for line in m.group(1).strip().splitlines():
        label, count = line.strip().lstrip('❌').strip().rsplit(':', 1)
        out[label.strip()] = int(count)
    return out


# ---------- fonte 3: cliente experimental ----------

def client_log(version: str):
    return json.loads(read(DATA_ROOT / 'client' / 'logs' / f'{version}.json'))


def client_matrix():
    logs = {v: client_log(v) for v in VERSIONS}
    cases = [r['name'] for r in logs['v1']['results']]
    matrix = {}
    for v in VERSIONS:
        for r in logs[v]['results']:
            if r['passed']:
                mark = 'passou'
            elif r['receivedStatus'] is None:
                mark = 'cascata'  # setup falhou antes da chamada medida
            elif r['receivedStatus'] < 400:
                mark = f"silenciosa ({r['receivedStatus']})"
            else:
                mark = f"rejeitada ({r['receivedStatus']})"
            matrix[(r['name'], v)] = mark
    return cases, matrix, logs


# ---------- tabela curada: mudança planejada × evidências ----------
# O mapeamento semântico (qual mudança causou qual efeito) é interpretação
# do experimento; os dados brutos estão nos relatórios citados.

PLANNED = [
    ('v2', 'Campo opcional description em Product', 'Compatível',
     'nenhum (changelog: response-optional-property-added / new-optional-request-property)',
     'sem efeito — 10/10', 'sem falhas novas'),
    ('v2', 'Campo opcional category em Product + query ?category=', 'Compatível',
     'nenhum (changelog: new-optional-request-parameter)',
     'sem efeito — 10/10', 'sem falhas novas'),
    ('v2', 'Novo endpoint GET /products/:id/orders', 'Compatível',
     'nenhum (changelog: endpoint-added)', 'sem efeito', 'sem falhas novas'),
    ('v2', 'Novo endpoint POST /orders/bulk', 'Compatível',
     'nenhum (changelog: endpoint-added)', 'sem efeito', 'sem falhas novas'),
    ('v3', 'Renomeação price → unitPrice', 'Incompatível',
     'new-required-request-property + response-required-property-removed',
     'GET 200 porém sem price (silenciosa); POST 400; PUT/DELETE em cascata',
     'conforme o próprio contrato v3'),
    ('v3', 'stock: number → string', 'Incompatível',
     'request-property-type-changed + response-property-type-changed',
     'GET 200 porém stock string (silenciosa); contribui para o 400 do POST',
     'conforme o próprio contrato v3'),
    ('v4', 'category obrigatório no POST /products', 'Incompatível',
     'request-property-became-required',
     'POST /products 400 (motivo adicional ao da v3)',
     'conforme o próprio contrato v4'),
    ('v4', 'Remoção do campo status da resposta de Order', 'Incompatível',
     'response-required-property-removed (×6 operações)',
     'GET/POST/PUT de Order: 200/201 porém sem status (todas silenciosas)',
     'conforme o próprio contrato v4'),
    ('v5', 'Envelope { data } nas respostas de Order', 'Incompatível',
     'response-body-type-changed + response-required-property-removed',
     '200/201 porém campos fora do lugar (silenciosa); setups em cascata',
     'conforme o próprio contrato v5'),
    ('v5', 'Remoção do DELETE /orders/:id', 'Incompatível',
     'api-removed-without-deprecation',
     'não exercitado diretamente: o setup do caso já falha no envelope (cascata)',
     'conforme o próprio contrato v5'),
]


def main():
    cases, matrix, logs = client_matrix()

    lines = []
    add = lines.append
    add('# Consolidação do experimento — mudanças contratuais × breaking changes')
    add('')
    add('Gerado por `scripts/consolidate.py` a partir dos artefatos em '
        '`contracts/`, `reports/` e `client/logs/`.')
    add('')

    # --- visão geral por transição ---
    add('## 1. Visão geral por transição de versão')
    add('')
    add('| Transição | oasdiff breaking (errors) | oasdiff (warnings) | Cliente v1 (casos ok) | Schemathesis (falhas não sistemáticas) |')
    add('|---|---|---|---|---|')
    for a, b in TRANSITIONS:
        e, w, _ = oasdiff_counts(f'{a}-{b}')
        passed = logs[b]['passed']
        total = logs[b]['total']
        fails = schemathesis_failures(b)
        non_noise = {k: v for k, v in fails.items() if 'Unsupported methods' not in k}
        noise = '; '.join(f'{k}: {v}' for k, v in non_noise.items()) or 'nenhuma'
        add(f'| {a} → {b} | {e} | {w} | {passed}/{total} | {noise} |')
    e, w, _ = oasdiff_counts('v1-v5')
    add(f'| **v1 → v5 (acumulado)** | **{e}** | **{w}** | {logs["v5"]["passed"]}/{logs["v5"]["total"]} | — |')
    add('')
    add(f'Linha de base: cliente contra a própria v1 = '
        f'{logs["v1"]["passed"]}/{logs["v1"]["total"]}.')
    add('')
    add('Ruído sistemático (constante, excluído da tabela): método TRACE não '
        'declarado responde 404 em vez de 405 (comportamento padrão do NestJS; '
        'uma ocorrência por caminho — 4 caminhos na v1, 6 a partir da v2).')
    add('')

    # --- matriz cliente ---
    add('## 2. Matriz do cliente experimental (payloads congelados na v1)')
    add('')
    add('| Caso | ' + ' | '.join(VERSIONS) + ' |')
    add('|---|' + '---|' * len(VERSIONS))
    for c in cases:
        row = ' | '.join(matrix[(c, v)] for v in VERSIONS)
        add(f'| {c} | {row} |')
    add('')
    add('Legenda: **passou** = status e estrutura conforme a v1; '
        '**rejeitada (4xx)** = ruptura explícita; '
        '**silenciosa (2xx)** = status de sucesso com estrutura incompatível; '
        '**cascata** = o setup do caso falhou antes da chamada medida.')
    add('')

    # --- tabela mestre ---
    add('## 3. Cruzamento: mudança planejada × três fontes de evidência')
    add('')
    add('| Versão | Mudança contratual | Classificação | oasdiff | Efeito no cliente v1 | Schemathesis |')
    add('|---|---|---|---|---|---|')
    for row in PLANNED:
        add('| ' + ' | '.join(row) + ' |')
    add('')

    # --- síntese ---
    add('## 4. Síntese quantitativa')
    add('')
    silent = sum(1 for v in VERSIONS for c in cases
                 if matrix[(c, v)].startswith('silenciosa'))
    rejected = sum(1 for v in VERSIONS for c in cases
                   if matrix[(c, v)].startswith('rejeitada'))
    cascade = sum(1 for v in VERSIONS for c in cases
                  if matrix[(c, v)] == 'cascata')
    add(f'- Falhas do cliente ao longo de v2–v5: '
        f'{silent} silenciosas (2xx), {rejected} rejeições explícitas (4xx), '
        f'{cascade} em cascata.')
    add('- Trajetória do cliente: ' + ' → '.join(
        f'{logs[v]["passed"]}/{logs[v]["total"]}' for v in VERSIONS) + '.')
    add('- Todas as mudanças planejadas como incompatíveis foram detectadas '
        'antecipadamente pelo oasdiff no nível de contrato (categorias de erro '
        'na Seção 3 acima); nenhuma mudança compatível da v2 gerou erro ou falha.')
    add('- O acumulado v1→v5 (26 errors) é menor que a soma das transições '
        '(31 errors) porque estados intermediários colapsam no diff direto — '
        'p.ex., endpoints criados após a v1 não aparecem, e mudanças '
        'sobrepostas ao mesmo campo contam uma única vez.')
    add('- O Schemathesis não acusa a quebra ENTRE versões (cada versão é '
        'conforme ao próprio contrato); seu papel no experimento foi garantir '
        'que o contrato publicado é fiel à implementação — pré-condição para '
        'que o diff contratual (oasdiff) e o impacto no cliente sejam '
        'atribuíveis às mudanças planejadas, além de ter revelado, na fase de '
        'construção, não-conformidades reais (null em opcionais, faixa de '
        'productId, status apagado por PUT parcial).')

    out = DATA_ROOT / 'reports' / 'consolidacao.md'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'Gerado: {out}')


if __name__ == '__main__':
    main()
