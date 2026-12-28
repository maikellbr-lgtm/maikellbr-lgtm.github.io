const $ = s => document.querySelector(s);
const previa = new URLSearchParams(location.search).has('previa');
const CHAVE = previa ? 'pedido-previa' : 'pedido';
let dados, produtos = new Map(), escolha = {}, pedido = [];

function avisar(t) {
  const r = $('#recado'); r.textContent = t; r.hidden = false;
  clearTimeout(avisar.t); avisar.t = setTimeout(() => r.hidden = true, 3000);
}
const vars = m => `--f:${hex(m.fundo)};--ft:${textoSobre(m.fundo)};--d:${hex(m.destaque)};--dt:${textoSobre(m.destaque)}`;
const temPromo = p => p.promoQtd > 1 && p.promoPreco > 0;

function cartao(p, m) {
  const e = escolha[p.id] ??= {}, cor = p.cores.find(c => c.nome === e.cor);
  const op = (tipo, valor, dentro, off) => `<button type="button" class="op" data-p="${esc(p.id)}" data-tipo="${tipo}" data-v="${esc(valor)}" aria-pressed="${e[tipo] === valor}" ${off ? 'disabled' : ''}>${dentro}</button>`;
  return `<div class="foto">${p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">` : desenho((cor || p.cores[0])?.cor || m.destaque, m.destaque)}</div>
  <div class="info"><div><h3>${esc(p.nome)}</h3>${p.descricao ? `<p class="desc">${esc(p.descricao)}</p>` : ''}</div>
  <div><p class="preco">${reais(p.preco)}</p>${temPromo(p) ? `<span class="promo">${p.promoQtd} por ${reais(p.promoPreco)}</span>` : ''}</div>
  ${p.cores.length ? `<fieldset><legend>Cor</legend><div class="ops">${p.cores.map(c => op('cor', c.nome, `<span class="bola" style="background:${hex(c.cor)}"></span>${esc(c.nome)}`, !c.disponivel)).join('')}</div></fieldset>` : ''}
  ${p.tamanhos.length ? `<fieldset><legend>Tamanho</legend><div class="ops">${p.tamanhos.map(t => op('tam', t, esc(t))).join('')}</div></fieldset>` : ''}
  <p class="aviso-item" role="alert" ${e.erro ? '' : 'hidden'}>${esc(e.erro)}</p>
  <button type="button" class="btn" data-add="${esc(p.id)}" ${p.disponivel ? '' : 'disabled'}>${p.disponivel ? 'Colocar no pedido' : 'Em falta'}</button></div>`;
}

function desenhar() {
  const l = dados.loja, marcas = dados.marcas.filter(m => m.produtos.length);
  document.title = l.nome;
  $('#topo').innerHTML = `${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}<h1>${esc(l.nome)}</h1><p>${esc(l.frase)}</p>`;
  $('#nav').innerHTML = marcas.map(m => `<a href="#${esc(m.id)}" style="${vars(m)}">${esc(m.nome)}</a>`).join('');
  $('#loja').innerHTML = marcas.map(m => `<section class="marca" id="${esc(m.id)}" style="${vars(m)}"><div class="larg"><h2>${esc(m.nome)}</h2>${m.frase ? `<p class="frase">${esc(m.frase)}</p>` : ''}
    <div class="grade">${m.produtos.map(p => `<article class="item" data-cartao="${esc(p.id)}">${cartao(p, m)}</article>`).join('')}</div></div></section>`).join('') || '<p class="larg">Ainda não há produtos.</p>';
  $('#rodape').textContent = `${l.nome}. Preços e disponibilidade confirmados pelo WhatsApp.`;
  barra();
}
function redesenhar(id, foco) {
  const {p, m} = produtos.get(id), el = [...document.querySelectorAll('[data-cartao]')].find(x => x.dataset.cartao === id);
  el.innerHTML = cartao(p, m);
  if (foco) [...el.querySelectorAll('.op')].find(b => b.dataset.tipo === foco.tipo && b.dataset.v === foco.v)?.focus({preventScroll: true});
}

function somar(id) { // aplica a promoção "X por Y" somando todas as cores e tamanhos do mesmo produto
  const {p} = produtos.get(id), q = pedido.filter(i => i.id === id).reduce((s, i) => s + i.qtd, 0);
  return temPromo(p) ? Math.floor(q / p.promoQtd) * p.promoPreco + (q % p.promoQtd) * p.preco : q * p.preco;
}
const total = () => [...new Set(pedido.map(i => i.id))].reduce((s, id) => s + somar(id), 0);
const detalhe = i => [i.cor, i.tam && 'tamanho ' + i.tam].filter(Boolean).join(', ');
function barra() {
  const n = pedido.reduce((s, i) => s + i.qtd, 0);
  $('#barra').hidden = !n; document.body.classList.toggle('com-barra', !!n);
  $('#abrir').textContent = `Ver meu pedido (${n}) · ${reais(total())}`;
  try { localStorage.setItem(CHAVE, JSON.stringify(pedido)); } catch {}
}
function verPedido() {
  const d = $('#pedido');
  if (!pedido.length) { d.close(); return; }
  d.innerHTML = `<h2 id="tped">Meu pedido</h2>${pedido.map((i, n) => `<div class="linha"><div><b>${esc(produtos.get(i.id).p.nome)}</b><br>${esc(produtos.get(i.id).m.nome)}${detalhe(i) ? '<br>' + esc(detalhe(i)) : ''}</div>
    <div class="qtd"><button data-q="-1" data-n="${n}" aria-label="Tirar um">−</button><b>${i.qtd}</b><button data-q="1" data-n="${n}" aria-label="Pôr mais um">+</button></div></div>`).join('')}
    <div class="total"><span>Total</span><span>${reais(total())}</span></div>
    <div class="pilha"><button class="btn zap" id="enviar">Enviar pelo WhatsApp</button><button class="btn claro" id="fechar">Continuar escolhendo</button></div>`;
  if (!d.open) d.showModal();
}
function enviar() {
  let fone = String(dados.loja.whatsapp || '').replace(/\D/g, '');
  if (fone.length < 10) return alert('A loja ainda não cadastrou o número do WhatsApp.');
  if (fone.length <= 11) fone = '55' + fone;
  const texto = `Olá! Quero fazer este pedido:\n\n${pedido.map(i => { const {p, m} = produtos.get(i.id); return `${i.qtd}x ${m.nome} ${p.nome}${detalhe(i) ? ` (${detalhe(i)})` : ''}`; }).join('\n')}\n\nTotal: ${reais(total())}`;
  window.open(`https://wa.me/${fone}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) {
    const e = escolha[b.dataset.p]; e[b.dataset.tipo] = b.dataset.v; e.erro = '';
    redesenhar(b.dataset.p, {tipo: b.dataset.tipo, v: b.dataset.v});
  } else if (b.dataset.add) {
    const id = b.dataset.add, {p} = produtos.get(id), e = escolha[id];
    const falta = [p.cores.length && !e.cor && 'a cor', p.tamanhos.length && !e.tam && 'o tamanho'].filter(Boolean);
    if (falta.length) { e.erro = `Escolha ${falta.join(' e ')} primeiro.`; return redesenhar(id); }
    const igual = pedido.find(i => i.id === id && i.cor === e.cor && i.tam === e.tam);
    igual ? igual.qtd++ : pedido.push({id, cor: e.cor, tam: e.tam, qtd: 1});
    barra(); avisar('Pronto! Está no seu pedido.');
  } else if (b.dataset.q) {
    const i = pedido[b.dataset.n]; i.qtd += +b.dataset.q; if (i.qtd < 1) pedido.splice(b.dataset.n, 1);
    barra(); verPedido();
  } else if (b.id === 'abrir') verPedido();
  else if (b.id === 'fechar') $('#pedido').close();
  else if (b.id === 'enviar') enviar();
});

(async () => {
  try {
    dados = (previa && await lerRascunho()) || await lerPublicado();
    $('#previa').hidden = !previa;
    dados.marcas.forEach(m => m.produtos.forEach(p => produtos.set(p.id, {p, m})));
    try { pedido = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch {}
    // tira do pedido guardado o que saiu do catálogo ou ficou em falta
    pedido = pedido.filter(i => { const p = produtos.get(i.id)?.p; return p?.disponivel && (p.cores.length ? p.cores.some(c => c.nome === i.cor && c.disponivel) : !i.cor) && (p.tamanhos.length ? p.tamanhos.includes(i.tam) : !i.tam); });
    desenhar();
  } catch (e) { console.error(e); $('#loja').innerHTML = '<p class="larg">Não foi possível abrir o catálogo. Verifique a internet e tente de novo.</p>'; }
})();
