# Wealth Office

Sistema pessoal de gestão patrimonial com assessor financeiro de IA.
Controla fluxo de caixa, patrimônio, reserva de emergência e metas — e usa o
Claude para analisar tudo isso e recomendar caminhos.

---

## Como rodar

```bash
npm install
cp .env.example .env      # cole sua chave da Anthropic dentro
npm start                 # http://localhost:5173
```

O app funciona **inteiramente sem chave** — só o assessor de IA fica desligado.
Todo o resto (cadastros, cálculos, projeções, plano de metas, central de
decisões) roda no navegador, sem rede.

## Onde ficam os seus dados

No `localStorage` do seu navegador. Não sobem para servidor nenhum, não são
enviados para a nuvem, não passam por análise. A única exceção é quando você
pergunta algo ao assessor: aí o retrato financeiro é enviado ao servidor local,
que o repassa à API da Anthropic para gerar a resposta.

Como o dado vive no navegador, **limpar os dados do site apaga tudo**. Em
`Meus Dados → Backup` há exportação e importação em JSON. Exporte com
regularidade.

---

## Arquitetura

```
shared/engine.js     motor financeiro — funções puras, sem DOM e sem rede
shared/seed.js       dados iniciais (editáveis pelo app)
server/index.js      servidor HTTP: serve o app e expõe /api/assessor
server/assessor.js   prompt do sistema + laço de ferramentas do Claude
server/tools.js      as 7 ferramentas que o Claude pode chamar
app/                 interface (JavaScript puro, sem build, sem framework)
```

A decisão central é que **o motor financeiro é compartilhado entre a interface
e a IA**. A tela de projeção e a ferramenta `projetar_patrimonio` chamam a mesma
função. Não existe a possibilidade de o assessor citar um número diferente do
que está no painel.

### Por que o Claude usa ferramentas em vez de receber um texto

A abordagem ingênua é montar um parágrafo com os dados do usuário e colar no
prompt. Funciona até o modelo precisar calcular algo — e aí ele erra, porque
LLM não é planilha.

Aqui o Claude recebe **ferramentas**, não números:

| Ferramenta | O que faz |
|---|---|
| `obter_panorama` | retrato completo: fluxo, patrimônio, reserva, saúde, metas, eventos futuros |
| `obter_diagnostico` | pontos fortes/fracos, riscos, oportunidades, recomendações |
| `avaliar_compra` | veredito e impacto de uma compra específica |
| `projetar_patrimonio` | juros compostos com aportes, já corrigido pela inflação |
| `simular_plano_de_metas` | alocação mês a mês do superávit entre as metas |
| `calcular_aporte_para_meta` | quanto aportar por mês, ou em quanto tempo chega |
| `resumo_de_gastos` | gastos realizados do mês, contra o orçamento e contra a própria média |
| `taxas_de_mercado` | Selic, CDI e IPCA em tempo real na API do Banco Central |

A conta é feita pelo código, sempre certa. O raciocínio, a priorização e a
linguagem são do Claude. O prompt do sistema proíbe explicitamente citar
qualquer número que não tenha vindo de uma ferramenta, e a interface mostra
quais ferramentas foram usadas em cada resposta.

### Configuração do modelo

`claude-opus-5` com *adaptive thinking*. O laço tem teto de 8 voltas e trata
`pause_turn`, `refusal` e falha de ferramenta sem derrubar a conversa.
Está ativado o *server-side fallback* (`fallbacks: 'default'`): se uma política
recusar a requisição, a API a reexecuta num modelo de retaguarda dentro da mesma
chamada, em vez de simplesmente parar. Trocar o modelo: `ANTHROPIC_MODEL` no `.env`.

---

## O que o motor calcula

O que diferencia isto de uma planilha é que **rendas e despesas têm data de
início e fim**. Uma renda extra que acaba em setembro não é um número fixo: o
motor sabe que o superávit cai naquele mês, e toda projeção, plano e
recomendação já nasce sabendo disso.

- **Fluxo mensal** em qualquer mês do futuro, com rendas/despesas vigentes naquele mês
- **Patrimônio** bruto, líquido e por classe de ativo, com concentração da carteira
- **Reserva de emergência** dimensionada sobre o custo mensal real
- **Saúde financeira** — score 0–100 com cinco fatores ponderados
- **Projeção** com juros compostos, aporte crescente e correção pela inflação
- **Plano de metas** — alocador que distribui o superávit mês a mês respeitando
  prazos e prioridades, e diz quando cada meta fecha de verdade
- **Central de decisões** — avalia uma compra pelo *impacto marginal*: quanto ela
  consome da reserva, quantos meses de superávit custa e quanto atrasa as metas
- **Lançamentos** — o realizado do dia a dia, comparado ao orçamento categoria a
  categoria, com desvio de cada uma frente à própria média histórica

### Orçamento e realidade são coisas separadas

As **despesas recorrentes** são o *plano*: aluguel, faculdade, academia — o que
você sabe que vai sair. Os **lançamentos** são o *realizado*: o mercado de terça,
o Uber de ontem.

Os dois nunca se somam. Se somassem, cada conta de luz apareceria duas vezes e o
orçamento pareceria o dobro do que é. Eles se comparam — e a diferença entre os
dois é a informação que interessa: qual categoria estourou, quanto você gastou em
coisas que nem estavam previstas, e se este mês foge da sua própria média.

O fluxo que alimenta projeções e metas continua sendo o planejado; lançamento não
altera projeção. Isso é deliberado: um mês atípico não deve reescrever o seu
plano de dez anos.

---

### Cor nos gráficos

A paleta de categorias é a paleta categórica documentada, validada por script
para daltonismo (protanopia e deuteranopia) contra as duas superfícies do app,
clara e escura. Dela foram removidos o **vermelho**, o **verde** e o **laranja**:
nesta interface vermelho quer dizer "estourou o orçamento" e verde quer dizer
"dentro do plano", e uma categoria não pode se parecer com um veredito.

As cores saem em ordem canônica fixa e nunca ciclam — "Alimentação" não troca de
cor porque num mês gastou-se mais com ela. Acima de cinco categorias, o restante
vira "Outras" em cinza neutro.

## Limites conhecidos

- O plano de metas não aplica rendimento sobre o dinheiro já alocado — é uma
  premissa conservadora, então as datas reais tendem a chegar um pouco antes.
- As taxas do Banco Central dependem de acesso à internet; sem ele, a ferramenta
  devolve erro e o assessor é instruído a dizer que não conseguiu verificar.
- Não há login nem multiusuário: é um app de uma pessoa, rodando na sua máquina.
- Lançamentos são digitados à mão. Não há importação de extrato nem Open Finance —
  é o próximo passo natural, e o modelo de dados já comporta.

## Escopo do assessor

O assessor recomenda **alocação por classe de ativo** (liquidez diária, renda
fixa pós-fixada, prefixada, indexada à inflação, renda variável) e explica como
cada classe funciona. Ele não indica ativos específicos por nome. Essa fronteira
é deliberada: recomendação personalizada e remunerada de valores mobiliários é
atividade regulada pela CVM (Resolução CVM 19), e ela precisa estar desenhada no
produto desde o começo, não depois.
