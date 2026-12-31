# The Metal Club 2.0

Descoberta de metal e rock pelo gosto de cada pessoa. https://the-metal-club.vercel.app

Site estático, sem build. A Vercel publica o que entra na branch `main`.

| Arquivo | O que tem |
| --- | --- |
| `index.html` | Estrutura da página e metadados de compartilhamento |
| `app.css` | Visual (a cor da tela vem da capa do álbum) |
| `app.js` | Recomendador, player, notas, selos, telas e textos em PT, EN e ES |
| `data.js` | Catálogo: 108 bandas, 631 álbuns e as músicas, com IDs do Deezer |
| `img/` | Logo, brasões e imagem de compartilhamento |

Prévias, capas e fotos vêm do Deezer. O estado fica no `localStorage` (chave `tmc3`).

Para testar localmente: `python3 -m http.server` nesta pasta.
