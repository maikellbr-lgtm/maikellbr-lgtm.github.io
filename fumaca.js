// Fumaça animada do fundo. A cor acompanha a marca que está na tela.
const fumaca = (() => {
  const cv = document.querySelector('#fumaca'), cx = cv.getContext('2d');
  const parado = matchMedia('(prefers-reduced-motion: reduce)'), LADO = 200, ESCALA = .5;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  let L, A, nuvens = [], cor = [[205, 214, 218], [205, 214, 218]], alvo = cor, antes = 0, quadro = 0;

  // Textura de fumaça: ruído em várias escalas, sumindo nas bordas.
  function textura() {
    const n = 32, g = Array.from({length: n * n}, Math.random), s = t => t * t * (3 - 2 * t);
    const ruido = (x, y) => {
      const a = Math.floor(x), b = Math.floor(y), u = s(x - a), v = s(y - b), p = (i, j) => g[(j % n) * n + i % n];
      return (p(a, b) * (1 - u) + p(a + 1, b) * u) * (1 - v) + (p(a, b + 1) * (1 - u) + p(a + 1, b + 1) * u) * v;
    };
    const c = document.createElement('canvas'); c.width = c.height = LADO;
    const x = c.getContext('2d'), im = x.createImageData(LADO, LADO);
    for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
      const u = i / LADO, v = j / LADO, torce = ruido(u * 3 + 9, v * 3 + 9) * 2.2;
      let f = 0; for (let o = 0, amp = .5, k = 3; o < 4; o++, amp /= 2, k *= 2) f += amp * (1 - Math.abs(2 * ruido(u * k + torce, v * k + torce * .6) - 1)); // cristas viram fiapos
      const borda = Math.max(0, 1 - Math.hypot(u - .5, v - .5) * 2);
      const k = (j * LADO + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255;
      im.data[k + 3] = 255 * Math.min(1, Math.max(0, f - .38) ** 1.5 * 3.4) * s(borda);
    }
    x.putImageData(im, 0, 0); return c;
  }
  const texturas = [textura(), textura(), textura()];
  const nova = vida => ({t: texturas[Math.random() * 3 | 0], x: Math.random(), y: .25 + Math.random(), r: Math.random() * 6.3, giro: (Math.random() - .5) * .09,
    sobe: .018 + Math.random() * .03, lado: (Math.random() - .5) * .03, tam: .55 + Math.random() * .6, dura: 14 + Math.random() * 14, vida});

  function medir() {
    const l = Math.round(cv.clientWidth * ESCALA), a = Math.round(cv.clientHeight * ESCALA);
    if (l === L && a === A) return;
    L = cv.width = l; A = cv.height = a;
    const n = innerWidth < 700 ? 22 : 30;
    if (nuvens.length !== n) nuvens = Array.from({length: n}, () => nova(Math.random()));
    if (parado.matches) pintar(0);
  }
  function pintar(dt) {
    const p = parado.matches ? 1 : Math.min(1, dt * 1.5);
    cor = cor.map((c, i) => c.map((v, j) => v + (alvo[i][j] - v) * p));
    cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, L, A);
    const base = Math.max(L, A * .7);
    nuvens.forEach((n, i) => {
      n.vida += dt / n.dura; if (n.vida >= 1) n = nuvens[i] = nova(0);
      n.y -= n.sobe * dt; n.x += n.lado * dt; n.r += n.giro * dt;
      const lado = base * n.tam * (.7 + n.vida * .6);
      cx.globalAlpha = Math.sin(n.vida * Math.PI) * .6;
      cx.setTransform(Math.cos(n.r), Math.sin(n.r), -Math.sin(n.r), Math.cos(n.r), n.x * L, n.y * A);
      cx.drawImage(n.t, -lado / 2, -lado / 2, lado, lado);
    });
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-in'; // tinge só onde há fumaça
    const g = cx.createLinearGradient(0, 0, L, A);
    cor.forEach((c, i) => g.addColorStop(i, `rgb(${c.map(Math.round)})`));
    cx.fillStyle = g; cx.fillRect(0, 0, L, A);
  }
  function passo(agora) {
    quadro = requestAnimationFrame(passo);
    if (agora - antes < 30) return; // cerca de 30 quadros por segundo, para poupar bateria
    pintar(Math.min(.1, (agora - antes) / 1000)); antes = agora;
  }
  function ligar() {
    cancelAnimationFrame(quadro);
    if (parado.matches) pintar(0); else if (!document.hidden) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  }
  medir(); ligar();
  addEventListener('resize', medir); document.addEventListener('visibilitychange', ligar); parado.addEventListener('change', ligar);
  return {cor(a, b) { const x = rgb(a), y = rgb(b); alvo = [x, x.map((v, i) => v * .6 + y[i] * .4)]; if (parado.matches) pintar(0); }, parado: () => parado.matches};
})();
