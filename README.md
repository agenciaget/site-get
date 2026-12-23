# Site da Agência Get

Versão estática (HTML, CSS e JavaScript puro) do site que rodava em WordPress + Elementor.
Não há build nem dependências: a Vercel publica a pasta como está.

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Todo o conteúdo. Cada seção começa com um comentário, ex.: `<!-- ===== Cases ===== -->` |
| `assets/css/style.css` | Estilos. O fim do arquivo reúne os ajustes de desempenho e efeitos |
| `assets/js/main.js` | Interações: carrosséis, textos animados, jornada, menu, chat |
| `assets/img`, `assets/fonts` | Imagens e fontes (Questrial e Figtree) |
| `vercel.json` | Cache e redirecionamentos |
| `nova/` | Hero do site novo, em teste no endereço `/nova` (fora do Google até ser aprovada) |

## Como editar

- **Texto:** procure a frase em `index.html` e troque.
- **Estilo de um bloco:** veja a classe `el-xxxxxxx` no HTML e procure por ela no CSS.
- **Números do topo:** altere `data-count` (e o texto) em `index.html`.
- **Barras dos cases:** altere `--fim` em `index.html`.
- **Texto digitado:** altere `data-frases` em `index.html`.
- **Chat:** o ID do Typebot aparece em `index.html` (iframe) e no fim de `main.js` (bolha).

## Rodar no computador

```bash
npx serve .
```

Abrir o `index.html` com dois cliques não funciona: os caminhos começam em `/`.
