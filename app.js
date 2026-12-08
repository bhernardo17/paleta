// Paleta: extrai as cores dominantes de uma imagem com k-means, direto no navegador.

const $ = (sel) => document.querySelector(sel);

const els = {
  dropzone: $("#dropzone"),
  arquivo: $("#arquivo"),
  preview: $("#preview"),
  dica: $("#dica"),
  qtd: $("#qtd"),
  qtdValor: $("#qtdValor"),
  exemplo: $("#exemplo"),
  resultado: $("#resultado"),
  faixa: $("#faixa"),
  cores: $("#cores"),
  pares: $("#pares"),
  codigo: $("#codigo"),
  copiarCodigo: $("#copiarCodigo"),
  abas: document.querySelectorAll(".abas button"),
  toast: $("#toast"),
};

let imagemAtual = null;
let paletaAtual = [];
let formato = "css";

/* ---------- utilidades de cor ---------- */

const paraHex = ([r, g, b]) =>
  "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function luminancia([r, g, b]) {
  const canal = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const BRANCO = [255, 255, 255];
const PRETO = [0, 0, 0];

// Pares da paleta legíveis como texto e fundo, do maior contraste para o menor.
function paresAcessiveis(paleta, minimo = 4.5) {
  const pares = [];
  paleta.forEach((a, i) => {
    paleta.slice(i + 1).forEach((b) => {
      const razao = contraste(a.rgb, b.rgb);
      if (razao < minimo) return;
      // a cor mais presente na imagem vira fundo
      const [fundo, texto] = a.peso >= b.peso ? [a, b] : [b, a];
      pares.push({ fundo, texto, razao });
    });
  });
  return pares.sort((x, y) => y.razao - x.razao);
}

/* ---------- leitura da imagem ---------- */

function amostrarPixels(img, lado = 120) {
  const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * escala));
  const h = Math.max(1, Math.round(img.naturalHeight * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // ignora transparência
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  return pixels;
}

/* ---------- k-means com inicialização k-means++ ---------- */

const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function kmeans(pixels, k, iteracoes = 12) {
  if (pixels.length === 0) return [];
  k = Math.min(k, pixels.length);

  // k-means++: espalha os centros iniciais
  const centros = [pixels[Math.floor(Math.random() * pixels.length)].slice()];
  while (centros.length < k) {
    const d = pixels.map((p) => Math.min(...centros.map((c) => dist2(p, c))));
    const soma = d.reduce((a, b) => a + b, 0);
    if (soma === 0) break;
    let alvo = Math.random() * soma;
    let idx = 0;
    while (alvo > d[idx]) alvo -= d[idx++];
    centros.push(pixels[Math.min(idx, pixels.length - 1)].slice());
  }

  let grupos = new Array(pixels.length).fill(0);
  for (let it = 0; it < iteracoes; it++) {
    grupos = pixels.map((p) => {
      let melhor = 0, menor = Infinity;
      centros.forEach((c, i) => {
        const dd = dist2(p, c);
        if (dd < menor) { menor = dd; melhor = i; }
      });
      return melhor;
    });
    const somas = centros.map(() => [0, 0, 0, 0]);
    pixels.forEach((p, i) => {
      const s = somas[grupos[i]];
      s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    });
    somas.forEach((s, i) => { if (s[3]) centros[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }

  const contagem = centros.map(() => 0);
  grupos.forEach((g) => contagem[g]++);
  return centros
    .map((rgb, i) => ({ rgb: rgb.map(Math.round), peso: contagem[i] / pixels.length }))
    .filter((c) => c.peso > 0)
    .sort((a, b) => b.peso - a.peso);
}

/* ---------- renderização ---------- */

function selo(rotulo, passou) {
  return `<span class="selo ${passou ? "ok" : "nao"}">${rotulo}</span>`;
}

function render() {
  els.faixa.innerHTML = paletaAtual
    .map((c) => `<div style="flex:${c.peso};background:${c.hex}"></div>`)
    .join("");

  els.cores.innerHTML = paletaAtual
    .map((c) => {
      const cBranco = contraste(c.rgb, BRANCO);
      const cPreto = contraste(c.rgb, PRETO);
      const texto = cBranco >= cPreto ? "#fff" : "#111";
      return `
        <li class="cor">
          <button type="button" style="background:${c.hex};color:${texto}" data-hex="${c.hex}" aria-label="Copiar ${c.hex}">
            <span>${c.hex.toUpperCase()}</span>
          </button>
          <div class="info">
            <code>rgb(${c.rgb.join(", ")})</code>
            <span>${(c.peso * 100).toFixed(1)}% da imagem</span>
            <div class="selos">
              ${selo(`branco ${cBranco.toFixed(1)}`, cBranco >= 4.5)}
              ${selo(`preto ${cPreto.toFixed(1)}`, cPreto >= 4.5)}
            </div>
          </div>
        </li>`;
    })
    .join("");

  renderPares();
  renderCodigo();
  els.resultado.hidden = false;
}

function renderPares() {
  const pares = paresAcessiveis(paletaAtual).slice(0, 6);
  if (pares.length === 0) {
    els.pares.innerHTML = `<li class="sem-pares">Nenhum par desta paleta chega a 4.5:1. Tente aumentar o número de cores.</li>`;
    return;
  }
  els.pares.innerHTML = pares
    .map(({ fundo, texto, razao }) => {
      // arredonda para baixo, para nunca mostrar um contraste maior que o real
      const valor = (Math.floor(razao * 10) / 10).toFixed(1);
      return `
        <li>
          <button type="button" style="background:${fundo.hex};color:${texto.hex}"
            data-css="background: ${fundo.hex}; color: ${texto.hex};"
            aria-label="Copiar CSS: texto ${texto.hex} sobre fundo ${fundo.hex}, contraste ${valor} para 1">
            <strong>Aa</strong>
            <span>${texto.hex.toUpperCase()} em ${fundo.hex.toUpperCase()}</span>
            <span>${valor}:1 ${razao >= 7 ? "AAA" : "AA"}</span>
          </button>
        </li>`;
    })
    .join("");
}

function renderCodigo() {
  const nome = (i) => `cor-${i + 1}`;
  let saida = "";
  if (formato === "css") {
    saida = ":root {\n" + paletaAtual.map((c, i) => `  --${nome(i)}: ${c.hex};`).join("\n") + "\n}";
  } else if (formato === "tailwind") {
    saida =
      "// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        paleta: {\n" +
      paletaAtual.map((c, i) => `          ${(i + 1) * 100}: "${c.hex}",`).join("\n") +
      "\n        },\n      },\n    },\n  },\n};";
  } else {
    saida = JSON.stringify(
      paletaAtual.map((c, i) => ({ nome: nome(i), hex: c.hex, rgb: c.rgb, proporcao: +c.peso.toFixed(3) })),
      null,
      2
    );
  }
  els.codigo.textContent = saida;
}

function processar() {
  if (!imagemAtual) return;
  const pixels = amostrarPixels(imagemAtual);
  paletaAtual = kmeans(pixels, +els.qtd.value).map((c) => ({ ...c, hex: paraHex(c.rgb) }));
  if (paletaAtual.length === 0) {
    els.resultado.hidden = true;
    return avisar("Essa imagem é toda transparente");
  }
  render();
}

/* ---------- entrada de arquivos ---------- */

function carregar(src) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    imagemAtual = img;
    els.preview.src = src;
    els.preview.hidden = false;
    els.dica.hidden = true;
    processar();
  };
  img.onerror = () => avisar("Não consegui abrir essa imagem");
  img.src = src;
}

function lerArquivo(file) {
  if (!file || !file.type.startsWith("image/")) return avisar("Envie um arquivo de imagem");
  const leitor = new FileReader();
  leitor.onload = () => carregar(leitor.result);
  leitor.readAsDataURL(file);
}

function imagemExemplo() {
  // gera um degradê no próprio canvas, sem depender de arquivo externo
  const c = document.createElement("canvas");
  c.width = 480; c.height = 300;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 480, 300);
  g.addColorStop(0, "#ff5b2e");
  g.addColorStop(0.45, "#ffb347");
  g.addColorStop(1, "#2b2d6e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 480, 300);
  ctx.fillStyle = "#1b1b1f";
  ctx.beginPath(); ctx.arc(340, 170, 70, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(40, 200, 140, 60);
  return c.toDataURL("image/png");
}

/* ---------- feedback ---------- */

let timerToast;
function avisar(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("visivel");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => els.toast.classList.remove("visivel"), 1600);
}

async function copiar(texto, msg) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(msg);
  } catch {
    avisar("Não foi possível copiar");
  }
}

/* ---------- eventos ---------- */

els.arquivo.addEventListener("change", (e) => lerArquivo(e.target.files[0]));

["dragenter", "dragover"].forEach((ev) =>
  els.dropzone.addEventListener(ev, (e) => { e.preventDefault(); els.dropzone.classList.add("ativa"); })
);
["dragleave", "drop"].forEach((ev) =>
  els.dropzone.addEventListener(ev, (e) => { e.preventDefault(); els.dropzone.classList.remove("ativa"); })
);
els.dropzone.addEventListener("drop", (e) => lerArquivo(e.dataTransfer.files[0]));
els.dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); els.arquivo.click(); }
});

window.addEventListener("paste", (e) => {
  const item = [...e.clipboardData.items].find((i) => i.type.startsWith("image/"));
  if (item) lerArquivo(item.getAsFile());
});

els.qtd.addEventListener("input", () => { els.qtdValor.textContent = els.qtd.value; });
els.qtd.addEventListener("change", processar);

els.exemplo.addEventListener("click", () => carregar(imagemExemplo()));

els.cores.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-hex]");
  if (btn) copiar(btn.dataset.hex, `${btn.dataset.hex.toUpperCase()} copiado`);
});

els.pares.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-css]");
  if (btn) copiar(btn.dataset.css, "CSS do par copiado");
});

els.abas.forEach((aba) =>
  aba.addEventListener("click", () => {
    formato = aba.dataset.formato;
    els.abas.forEach((a) => a.setAttribute("aria-selected", String(a === aba)));
    renderCodigo();
  })
);

els.copiarCodigo.addEventListener("click", () => copiar(els.codigo.textContent, "Código copiado"));
