# Site da Agência GET

Página única em HTML, CSS e JavaScript puro, publicada em https://www.agenciaget.com.
Não há build nem dependências: a Vercel publica a pasta como está a cada envio para a `main`.

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Todo o texto, os estilos e a tela de carregamento |
| `hero.js` | Cenas em 3D (montanha, logo girando, final) e a rolagem com inércia |
| `site.js` | Demonstrações das doze áreas, números, gráfico de lançamento e perpétuo |
| `img/`, `figtree.woff2` | Imagens e fonte |
| `img/compartilhar.jpg` | Imagem que aparece ao enviar o link no WhatsApp e nas redes |
| `vercel.json` | Redirecionamentos e cache |
| `assets/` | Arquivos do site anterior. A página atual não usa nada daqui |

## Como editar

- **Texto:** procure a frase em `index.html` e troque.
- **Valores dos lançamentos:** lista `valores` em `index.html`. `data-valor` é a altura do pico, em mil reais.
- **Mensagem do WhatsApp:** links `wa.me` em `index.html` (o texto vem depois de `?text=`).
- **Anos de agência:** contam sozinhos a partir de `data-desde`.

## Rodar no computador

```bash
npx serve .
```

Abrir o `index.html` com dois cliques não funciona: os caminhos começam em `/`.

## Versões anteriores

- Site anterior na raiz e página nova em `/nova`: commit `10cabf2`.
