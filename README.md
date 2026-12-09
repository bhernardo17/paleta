# Paleta.

Extraia as cores de qualquer imagem e leve direto para o código.

![Paleta com os pares de cores acessíveis](docs/pares-acessiveis.jpg)

Suba (ou cole com `Ctrl+V`) uma imagem e a Paleta devolve as cores dominantes com:

- **HEX e RGB** de cada cor, com um clique para copiar
- **Proporção** de cada cor na imagem, mostrada numa faixa
- **Contraste WCAG** de cada cor com texto branco e preto (selo verde a partir de 4.5:1, nível AA)
- **Pares acessíveis**: combinações de texto e fundo da própria paleta com contraste de 4.5:1 ou mais, prontas para copiar em CSS
- **Exportação** em variáveis CSS, `tailwind.config.js` ou JSON

Tudo roda no navegador. A imagem não é enviada para nenhum servidor.

## Como funciona

1. A imagem é reduzida para no máximo 120 px num `<canvas>`, o que deixa o cálculo rápido sem perder as cores principais.
2. Os pixels passam por um **k-means** com inicialização **k-means++**, que agrupa as cores parecidas e devolve o centro de cada grupo.
3. As cores são ordenadas pela quantidade de pixels de cada grupo.
4. O contraste segue a fórmula de luminância relativa da WCAG 2.1.

## Rodando localmente

Não tem build nem dependência. Basta abrir o `index.html` no navegador ou subir um servidor estático:

```bash
npx serve .
```

## Stack

HTML, CSS e JavaScript puro. Hospedável de graça na Vercel ou no GitHub Pages.

## Próximos passos

- [ ] Nomear as cores automaticamente ("laranja queimado", "azul petróleo")
- [ ] Exportar a paleta como imagem PNG

---

Feito por [Bhernardo Vieira](https://www.linkedin.com/in/bhernardo-ramos-vieira).
