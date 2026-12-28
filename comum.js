// Funções usadas tanto na loja quanto no painel de edição.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex = (c, padrao = '#888888') => /^#[0-9a-f]{6}$/i.test(c) ? c : padrao;
const reais = v => Number(v || 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Preto ou branco: o que der melhor leitura sobre a cor.
function textoSobre(cor) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex(cor).slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.0585 ? '#ffffff' : '#1b1b1b';
}

// Desenho mostrado enquanto o produto não tem foto.
function desenho(cor, tira) {
  const pe = `<path d="M50 8C24 8 14 34 18 66c3 24 8 38 6 62-2 30 8 48 28 48s31-18 28-48c-2-22 5-38 6-62C88 32 76 8 50 8Z" fill="${hex(cor)}"/>
    <path d="M50 38C40 58 26 70 21 92M50 38c10 20 26 32 31 54" fill="none" stroke="${hex(tira)}" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="37" r="6" fill="${hex(tira)}"/>`;
  return `<svg viewBox="0 0 230 190" aria-hidden="true"><g transform="rotate(-7 60 95) translate(6 2)">${pe}</g><g transform="translate(224 2) scale(-1 1) rotate(-7 60 95)">${pe}</g></svg>`;
}

// Rascunho guardado no aparelho (IndexedDB aguenta fotos; localStorage não).
function banco(modo, acao) {
  return new Promise((ok, erro) => {
    const ab = indexedDB.open('catalogo', 1);
    ab.onupgradeneeded = () => ab.result.createObjectStore('dados');
    ab.onerror = () => erro(ab.error);
    ab.onsuccess = () => {
      const tx = ab.result.transaction('dados', modo);
      const pedido = acao(tx.objectStore('dados'));
      tx.oncomplete = () => { ab.result.close(); ok(pedido.result); };
      tx.onerror = tx.onabort = () => { ab.result.close(); erro(tx.error); };
    };
  });
}
const lerRascunho = () => banco('readonly', s => s.get('rascunho'));
const gravarRascunho = d => banco('readwrite', s => s.put(d, 'rascunho'));
const apagarRascunho = () => banco('readwrite', s => s.delete('rascunho'));

async function lerPublicado() {
  const r = await fetch('catalogo.json', {cache: 'no-store'});
  if (!r.ok) throw new Error('Catálogo não encontrado');
  return r.json();
}
