# Resultados e conclusões do experimento

## O que foi investigado

O experimento avaliou duas questões:

1. mudanças incompatíveis no contrato OpenAPI podem ser detectadas antes de a nova versão da API entrar em execução?
2. quando um cliente antigo quebra, essa falha aparece necessariamente como erro HTTP?

Para responder, uma API REST foi publicada em cinco versões. A v1 serviu como linha de base; a v2 introduziu apenas mudanças compatíveis; v3, v4 e v5 introduziram mudanças incompatíveis planejadas. Em todas as versões foram observadas três camadas:

- o **oasdiff** comparou o contrato novo com o anterior;
- o **Schemathesis** verificou se a implementação cumpria o próprio contrato;
- um **cliente congelado na v1** executou as mesmas dez chamadas contra todas as versões.

## Principais resultados

As mudanças compatíveis da v2 não afetaram o cliente. A partir da v3, a compatibilidade caiu progressivamente:

| Versão | Casos compatíveis com a v1 | Situação |
|---|---:|---|
| v1 | 10/10 | linha de base |
| v2 | 10/10 | mudanças compatíveis sem impacto |
| v3 | 5/10 | renomeação de campo e mudança de tipo |
| v4 | 1/10 | novo campo obrigatório e campo removido da resposta |
| v5 | 0/10 | novo envelope de resposta e operação removida |

A trajetória completa pode ser auditada nos [logs do cliente](client/logs/) e na [consolidação](reports/consolidacao.md).

### A comparação de contratos antecipou as incompatibilidades

O oasdiff não apontou quebra na passagem de v1 para v2. Nas três transições incompatíveis seguintes foram registrados:

- **11 erros e 2 avisos** em v2→v3;
- **7 erros e 1 aviso** em v3→v4;
- **13 erros** em v4→v5.

As categorias detectadas correspondem às mudanças introduzidas: propriedade obrigatória adicionada ou removida, tipo alterado, corpo de resposta reestruturado e operação removida sem depreciação. Portanto, as classes de mudança que depois afetaram o cliente já estavam visíveis no contrato antes da execução da nova versão.

Os relatórios completos estão em [reports/oasdiff/](reports/oasdiff/).

### A maior parte das falhas foi silenciosa

Ao longo de v2–v5 ocorreram **24 falhas** nos casos do cliente:

- **13 falhas silenciosas:** a API respondeu `200` ou `201`, mas faltavam campos ou os dados estavam em formato incompatível;
- **3 rejeições explícitas:** a API respondeu `400`;
- **8 falhas em cascata:** o preparo do caso falhou antes da chamada medida.

O resultado mais relevante é que mais da metade das falhas veio acompanhada por um código de sucesso. Um monitoramento apoiado apenas em status HTTP não perceberia essas 13 incompatibilidades. O problema apareceria depois, por exemplo, em um cálculo incorreto ou em uma tela sem dados, já distante da mudança que o causou.

Os detalhes de cada chamada, incluindo status recebido e campos incompatíveis, estão em [client/logs/](client/logs/).

### As três técnicas têm papéis complementares

Os resultados não indicam que uma única ferramenta resolve todo o problema:

- o **oasdiff** identifica risco de incompatibilidade antes da publicação ao comparar contratos;
- o **Schemathesis** confirma que a implementação entrega o que seu próprio contrato declara;
- o **cliente legado** mostra o impacto real sobre quem continua usando as expectativas da v1.

O Schemathesis não encontrou divergências não sistemáticas entre as implementações e seus contratos. Isso sustenta a interpretação de que as falhas do cliente foram provocadas pelas mudanças contratuais planejadas, e não por defeitos acidentais de implementação.

Os relatórios registraram apenas um ruído constante relacionado ao método `TRACE`: o NestJS respondeu `404` onde o teste esperava `405`. Como o comportamento ocorreu em todas as versões, ele foi tratado separadamente da análise de evolução.

## Conclusão

Neste experimento controlado, a comparação entre contratos apontou antecipadamente todas as classes de mudança incompatível que depois afetaram o cliente. Ao mesmo tempo, a maior parte das quebras não se apresentou como erro HTTP, mas como resposta de sucesso com conteúdo diferente do esperado.

A recomendação prática é incorporar a comparação de contratos ao processo de publicação de novas versões e complementar o monitoramento por status HTTP com validação da estrutura das respostas. Sem essas duas medidas, mudanças incompatíveis podem chegar à produção sem um sinal explícito de falha.

## Limitações

Os resultados devem ser interpretados dentro do desenho experimental:

- a API possui domínio reduzido, com produtos e pedidos;
- há um único perfil de consumidor, congelado na v1;
- as mudanças foram selecionadas e introduzidas deliberadamente;
- o armazenamento é em memória e o ambiente é local.

Essas decisões permitem controlar as causas observadas, mas limitam a generalização direta para APIs de produção. Trabalhos futuros podem ampliar o número de consumidores, domínios, ferramentas e categorias de mudança.

## Onde conferir

- [Como ler os resultados gerados](README.md#como-ler-os-resultados-gerados)
- [Contratos OpenAPI](contracts/)
- [Relatórios do oasdiff](reports/oasdiff/)
- [Relatórios do Schemathesis](reports/schemathesis/)
- [Logs do cliente](client/logs/)
- [Consolidação gerada](reports/consolidacao.md)
