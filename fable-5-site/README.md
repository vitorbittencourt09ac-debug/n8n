# Fable 5 — experiência interativa ✦

Um site conceitual (estilo Awwwards) sobre o **Claude Fable 5**, o primeiro modelo da
família Claude 5 e a estreia da classe **Mythos** — um novo patamar acima do Opus.
A página ensina, seção a seção, o que há de novo e diferente no modelo.

## Como abrir

É um site 100% estático e autocontido (sem CDN, sem build):

```bash
cd fable-5-site
python3 -m http.server 8000
# abra http://localhost:8000
```

Abrir o `index.html` direto do disco também funciona — todas as dependências
estão vendorizadas em `vendor/` e `fonts/`.

## O que tem dentro

| Camada | Ferramenta |
|---|---|
| Nebulosa de brasas (hero + fundo reativo ao mouse e ao scroll) | **three.js** com `ShaderMaterial` customizado (~16k partículas, rotação diferencial) |
| Coreografia de scroll, preloader, contadores, tilt 3D, texto palavra a palavra | **GSAP** + ScrollTrigger + SplitText |
| Scramble nos links do menu | GSAP ScrambleTextPlugin |
| Cursor customizado, botões magnéticos, marquee, grain | GSAP `quickTo` + CSS |
| Tipografia | Fraunces (variável, itálico) + Space Grotesk (variável) |

## Seções

1. **Hero** — FABLE *cinco* sobre a galáxia de partículas
2. **A tese** — manifesto com revelação por palavra + escada Haiku → Sonnet → Opus → Mythos-class
3. **Em números** — 1M de contexto, 128K de saída, 5 níveis de esforço, retenção de 30 dias
4. **O que mudou** — seis rupturas em relação ao Opus (thinking sempre ativo, raciocínio resumido, refusal + fallbacks, horizonte longo, subagentes, prompting por objetivo)
5. **Fable × Mythos** — mesmo modelo, duas portas de entrada (Project Glasswing)
6. **Na prática** — snippet real da API com `claude-fable-5` e fallback para o Opus 4.8
7. **CTA** — as brasas se reacendem; link para o anúncio oficial

Respeita `prefers-reduced-motion` e degrada com elegância em telas touch.

> Página não-oficial, feita como estudo de microanimações e WebGL.
