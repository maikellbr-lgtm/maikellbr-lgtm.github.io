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
  const op = (tipo, valor, off) => `<button type="button" class="op" data-p="${esc(p.id)}" data-tipo="${tipo}" data-v="${esc(valor)}" aria-pressed="false" ${off ? 'disabled' : ''}>${esc(valor)}</button>`;
  return `<div class="foto">${p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nome)}" loading="lazy">` : semFoto(p.nome, m.destaque)}</div>
  <div class="info"><div><h3>${esc(p.nome)}</h3>${p.descricao ? `<p class="desc">${esc(p.descricao)}</p>` : ''}</div>
  <div><p class="preco">${reais(p.preco)}</p>${temPromo(p) ? `<span class="promo">${p.promoQtd} por ${reais(p.promoPreco)}</span>` : ''}</div>
  ${p.sabores.length ? `<fieldset><legend>Sabor</legend><div class="ops">${p.sabores.map(s => op('sabor', s.nome, !s.disponivel)).join('')}</div></fieldset>` : ''}
  ${p.tamanhos.length ? `<fieldset><legend>Tamanho</legend><div class="ops">${p.tamanhos.map(t => op('tam', t)).join('')}</div></fieldset>` : ''}
  <p class="aviso-item" role="alert" hidden></p>
  <button type="button" class="btn" data-add="${esc(p.id)}" ${p.disponivel ? '' : 'disabled'}>${p.disponivel ? 'Colocar no carrinho' : 'Em falta'}</button></div>`;
}

function desenhar() {
  const l = dados.loja, marcas = dados.marcas.filter(m => m.produtos.length);
  document.title = l.nome;
  $('#topo').innerHTML = `${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}<h1>${esc(l.nome)}</h1><p>${esc(l.frase)}</p>`;
  $('#nav').innerHTML = marcas.map(m => `<a href="#${esc(m.id)}" style="${vars(m)}">${esc(m.nome)}</a>`).join('');
  $('#loja').innerHTML = marcas.map(m => `<section class="marca" id="${esc(m.id)}" style="${vars(m)}"><div class="larg"><h2>${esc(m.nome)}</h2>${m.frase ? `<p class="frase">${esc(m.frase)}</p>` : ''}
    <div class="grade">${m.produtos.map(p => `<article class="item" data-cartao="${esc(p.id)}">${cartao(p, m)}</article>`).join('')}</div></div></section>`).join('') || '<p class="larg">Ainda não há produtos.</p>';
  $('#rodape').textContent = `${l.nome}. Preços e disponibilidade confirmados pelo WhatsApp.`;
  barra(); animar();
}
function erroNo(card, texto) { const a = card.querySelector('.aviso-item'); a.textContent = texto; a.hidden = !texto; }

// Cartões surgem ao rolar a página, e a fumaça pega a cor da marca que está no meio da tela.
function animar() {
  const surgir = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('visto'); surgir.unobserve(x.target); } }), {rootMargin: '0px 0px -8% 0px'});
  document.querySelectorAll('.item').forEach(x => surgir.observe(x));
  const tingir = m => m && fumaca.cor(hex(m.fundo), hex(m.destaque));
  const meio = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) tingir(dados.marcas.find(m => m.id === x.target.id)); }), {rootMargin: '-50% 0px -50% 0px'});
  document.querySelectorAll('.marca').forEach(x => meio.observe(x));
  tingir(dados.marcas.find(m => m.produtos.length));
}
// Uma cópia da foto voa até o carrinho e solta uma baforada ao chegar.
function voar(card) {
  if (fumaca.parado()) return;
  const foto = card.querySelector('.foto'), a = foto.getBoundingClientRect(), b = $('#abrir').getBoundingClientRect(), c = foto.cloneNode(true);
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  c.classList.add('voa'); c.setAttribute('aria-hidden', 'true');
  c.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.append(c);
  const dx = x - a.left - a.width / 2, dy = y - a.top - a.height / 2;
  c.animate([{transform: 'none', opacity: .95}, {transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: .5}], {duration: 600, easing: 'cubic-bezier(.5,0,.3,1)'}).onfinish = () => {
    c.remove();
    for (let i = 0; i < 7; i++) {
      const p = document.createElement('i'), ang = Math.PI * (1.1 + .8 * i / 6), d = 50 + Math.random() * 50;
      p.className = 'baforada'; p.style.cssText = `left:${x}px;top:${y}px`; document.body.append(p);
      p.animate([{transform: 'translate(-50%,-50%) scale(.3)', opacity: .75}, {transform: `translate(calc(-50% + ${Math.cos(ang) * d * 1.5}px),calc(-50% + ${Math.sin(ang) * d}px)) scale(1.8)`, opacity: 0}], {duration: 900 + Math.random() * 400, easing: 'ease-out'}).onfinish = () => p.remove();
    }
    $('#abrir').animate([{transform: 'scale(1)'}, {transform: 'scale(1.04)'}, {transform: 'scale(1)'}], 260);
  };
}

function somar(id) { // aplica a promoção "X por Y" somando todos os sabores e tamanhos do mesmo produto
  const {p} = produtos.get(id), q = pedido.filter(i => i.id === id).reduce((s, i) => s + i.qtd, 0);
  return temPromo(p) ? Math.floor(q / p.promoQtd) * p.promoPreco + (q % p.promoQtd) * p.preco : q * p.preco;
}
const total = () => [...new Set(pedido.map(i => i.id))].reduce((s, id) => s + somar(id), 0);
const detalhe = i => [i.sabor, i.tam && 'tamanho ' + i.tam].filter(Boolean).join(', ');
function barra() {
  const n = pedido.reduce((s, i) => s + i.qtd, 0);
  $('#barra').hidden = !n; document.body.classList.toggle('com-barra', !!n);
  $('#abrir').textContent = `Ver carrinho (${n}) · ${reais(total())}`;
  try { localStorage.setItem(CHAVE, JSON.stringify(pedido)); } catch {}
}
// Junta os itens do mesmo produto, porque a promoção vale para o conjunto.
const grupos = () => [...new Set(pedido.map(i => i.id))].map(id => ({...produtos.get(id), valor: somar(id), itens: pedido.filter(i => i.id === id)}));

function verPedido() {
  const d = $('#pedido');
  if (!pedido.length) { d.close(); return; }
  d.innerHTML = `<h2 id="tped">Meu carrinho</h2>${grupos().map(g => `<div class="grupo"><div class="cab"><div><b>${esc(g.p.nome)}</b><br><span class="desc">${esc(g.m.nome)}</span></div><b>${reais(g.valor)}</b></div>${g.itens.map(i => { const n = pedido.indexOf(i); return `<div class="linha"><span>${esc(detalhe(i) || 'Quantidade')}</span>
    <div class="qtd"><button data-q="-1" data-n="${n}" aria-label="Tirar um">−</button><b>${i.qtd}</b><button data-q="1" data-n="${n}" aria-label="Pôr mais um">+</button></div></div>`; }).join('')}</div>`).join('')}
    <div class="total"><span>Total</span><span>${reais(total())}</span></div>
    <div class="pilha"><button class="btn zap" id="enviar">Finalizar pelo WhatsApp</button><button class="btn claro" id="fechar">Continuar escolhendo</button></div>`;
  if (!d.open) d.showModal();
}
function enviar() {
  let fone = String(dados.loja.whatsapp || '').replace(/\D/g, '');
  if (fone.length < 10) return alert('A loja ainda não cadastrou o número do WhatsApp.');
  if (fone.length <= 11) fone = '55' + fone;
  const itens = grupos().map(g => `*${g.m.nome} ${g.p.nome}*: ${reais(g.valor)}\n${g.itens.map(i => `${i.qtd}x ${detalhe(i) || 'unidade'}`).join('\n')}`).join('\n\n');
  const texto = `Olá, ${dados.loja.nome}! Quero fazer este pedido:\n\n${itens}\n\n*Total: ${reais(total())}*`.replace(/\u00a0/g, ' ');
  window.open(`https://wa.me/${fone}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) {
    // Só marca o botão escolhido: a foto do produto não muda.
    (escolha[b.dataset.p] ??= {})[b.dataset.tipo] = b.dataset.v;
    b.parentElement.querySelectorAll('.op').forEach(o => o.setAttribute('aria-pressed', o === b));
    erroNo(b.closest('.item'), '');
  } else if (b.dataset.add) {
    const id = b.dataset.add, {p} = produtos.get(id), e = escolha[id] ??= {}, card = b.closest('.item');
    const falta = [p.sabores.length && !e.sabor && 'o sabor', p.tamanhos.length && !e.tam && 'o tamanho'].filter(Boolean);
    if (falta.length) return erroNo(card, `Escolha ${falta.join(' e ')} primeiro.`);
    const igual = pedido.find(i => i.id === id && i.sabor === e.sabor && i.tam === e.tam);
    igual ? igual.qtd++ : pedido.push({id, sabor: e.sabor, tam: e.tam, qtd: 1});
    barra(); voar(card); avisar('Pronto! Está no seu carrinho.');
  } else if (b.dataset.q) {
    const i = pedido[b.dataset.n]; i.qtd += +b.dataset.q; if (i.qtd < 1) pedido.splice(b.dataset.n, 1);
    barra(); verPedido();
    ($(`#pedido [data-n="${b.dataset.n}"][data-q="${b.dataset.q}"]`) || $('#enviar'))?.focus();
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
    pedido = pedido.filter(i => { const p = produtos.get(i.id)?.p; return p?.disponivel && (p.sabores.length ? p.sabores.some(s => s.nome === i.sabor && s.disponivel) : !i.sabor) && (p.tamanhos.length ? p.tamanhos.includes(i.tam) : !i.tam); });
    desenhar();
  } catch (e) { console.error(e); $('#loja').innerHTML = '<p class="larg">Não foi possível abrir o catálogo. Verifique a internet e tente de novo.</p>'; }
})();
