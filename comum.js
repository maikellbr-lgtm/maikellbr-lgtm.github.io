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

// Mostrado enquanto o produto não tem foto: a primeira letra do nome.
const semFoto = (nome, cor) => `<div class="semfoto" style="--d:${hex(cor)}" aria-hidden="true">${esc([...String(nome || '?').trim()][0] || '?')}</div>`;

// Catálogos e rascunhos antigos usavam "cores"; agora são "sabores".
function normalizar(d) {
  d?.marcas?.forEach(m => m.produtos?.forEach(p => {
    p.sabores ??= (p.cores || []).map(c => ({nome: c.nome, disponivel: c.disponivel}));
    delete p.cores;
  }));
  return d;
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
const lerRascunho = async () => normalizar(await banco('readonly', s => s.get('rascunho')));
const gravarRascunho = d => banco('readwrite', s => s.put(d, 'rascunho'));
const apagarRascunho = () => banco('readwrite', s => s.delete('rascunho'));

async function lerPublicado() {
  const r = await fetch('catalogo.json', {cache: 'no-store'});
  if (!r.ok) throw new Error('Catálogo não encontrado');
  return normalizar(await r.json());
}
