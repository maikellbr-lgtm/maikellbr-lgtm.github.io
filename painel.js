const $ = s => document.querySelector(s);
const PALETAS = [['#d8ecf3','#0b5c7d'],['#fbe6c8','#a8431c'],['#d9eedb','#1d6b41'],['#f9dbe2','#9b2348'],['#fff0b3','#1d2326'],['#e4dff5','#4b3391'],['#1d2326','#f5bd2e'],['#0b3d5c','#ff8a5c']];
let dados, abertos = new Set(), alvoFoto, fila = Promise.resolve();

function avisar(t, ms = 3500) {
  const r = $('#recado'); r.textContent = t; r.hidden = false;
  clearTimeout(avisar.t); avisar.t = setTimeout(() => r.hidden = true, ms);
}
function guardar() {
  const copia = structuredClone(dados);
  fila = fila.then(() => gravarRascunho(copia)).catch(() => avisar('Não consegui guardar neste aparelho. Pode estar sem espaço.'));
  return fila;
}
function lerPreco(t) {
  t = t.replace(/[^\d.,]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return Math.round((parseFloat(t) || 0) * 100) / 100;
}
const preco = v => v ? v.toFixed(2).replace('.', ',') : '';
// Caminhos como "marcas.0.produtos.1.nome" ligam cada campo ao dado.
const pegar = c => c.split('.').reduce((o, k) => o[k], dados);
function por(c, v) { const k = c.split('.'), u = k.pop(); (k.length ? pegar(k.join('.')) : dados)[u] = v; }
const campo = (c, nome, tipo = 'texto', dica = '') => {
  const v = pegar(c), mostra = tipo === 'preco' ? preco(v) : tipo === 'lista' ? v.join(', ') : tipo === 'numero' ? (v || '') : v;
  return `<label class="campo">${nome}<input type="${tipo === 'fone' ? 'tel' : tipo === 'cor' ? 'color' : 'text'}" ${tipo === 'preco' ? 'inputmode="decimal"' : tipo === 'numero' ? 'inputmode="numeric"' : ''} data-c="${c}" data-t="${tipo}" value="${esc(mostra)}">${dica ? `<small>${dica}</small>` : ''}</label>`;
};
const check = (c, nome) => `<label class="check"><input type="checkbox" data-c="${c}" data-t="sim" ${pegar(c) ? 'checked' : ''}>${nome}</label>`;
const bt = (acao, c, nome, cls = 'claro') => `<button type="button" class="btn ${cls}" data-a="${acao}" data-alvo="${c}">${nome}</button>`;
const foto = (c, vazio) => `<div><div class="mini">${pegar(c) ? `<img src="${esc(pegar(c))}" alt="Foto atual">` : vazio}</div><div class="acoes" style="margin-top:10px">${bt('foto', c, pegar(c) ? 'Trocar foto' : 'Pôr foto')}${pegar(c) ? bt('semfoto', c, 'Tirar foto', 'perigo') : ''}</div></div>`;

function produto(p, c, m) {
  return `<details class="prod" data-id="${esc(p.id)}" ${abertos.has(p.id) ? 'open' : ''}><summary>${esc(p.nome) || 'Sem nome'} <small>${reais(p.preco)}${p.disponivel ? '' : ', em falta'}</small></summary><div class="corpo">
  ${foto(c + '.foto', desenho(p.cores[0]?.cor || m.destaque, m.destaque))}
  <div class="dois">${campo(c + '.nome', 'Nome do chinelo')}${campo(c + '.descricao', 'Descrição curta')}${campo(c + '.preco', 'Preço de 1 par (R$)', 'preco')}</div>
  <div class="dois">${campo(c + '.promoQtd', 'Promoção: quantos pares', 'numero', 'Exemplo: 2. Deixe vazio se não tiver.')}${campo(c + '.promoPreco', 'Promoção: preço de todos (R$)', 'preco', 'Exemplo: 70,00')}</div>
  ${check(c + '.disponivel', 'Tem para vender')}
  <div><b>Cores</b>${p.cores.map((x, i) => `<div class="cor"><input type="color" aria-label="Escolher a cor" data-c="${c}.cores.${i}.cor" data-t="cor" value="${hex(x.cor)}"><input type="text" aria-label="Nome da cor" data-c="${c}.cores.${i}.nome" data-t="texto" value="${esc(x.nome)}">${check(`${c}.cores.${i}.disponivel`, 'Tem')}${bt('apagar', `${c}.cores.${i}`, 'Tirar', 'perigo')}</div>`).join('')}
  ${bt('novacor', c + '.cores', '+ Pôr outra cor')}</div>
  ${campo(c + '.tamanhos', 'Tamanhos', 'lista', 'Separe com vírgula: 35/36, 37/38, 39/40')}
  <div class="acoes">${bt('subir', c, 'Mover para cima')}${bt('descer', c, 'Mover para baixo')}${bt('apagar', c, 'Apagar chinelo', 'perigo')}</div></div></details>`;
}
function marca(m, i) {
  const c = 'marcas.' + i;
  return `<details class="caixa m" data-id="${esc(m.id)}" style="--d:${hex(m.destaque)}" ${abertos.has(m.id) ? 'open' : ''}><summary>${esc(m.nome) || 'Sem nome'} <small>${m.produtos.length} ${m.produtos.length === 1 ? 'chinelo' : 'chinelos'}</small></summary><div class="corpo">
  <div class="dois">${campo(c + '.nome', 'Nome da marca')}${campo(c + '.frase', 'Frase da marca')}</div>
  <div><b>Cores da marca</b><p style="margin-bottom:8px">Toque em uma combinação pronta ou escolha as suas.</p><div class="paletas">${PALETAS.map(([f, d], n) => `<button type="button" class="pal" data-a="paleta" data-alvo="${c}" data-n="${n}" aria-label="Combinação ${n + 1}" aria-pressed="${m.fundo === f && m.destaque === d}"><i style="background:${f}"></i><i style="background:${d}"></i></button>`).join('')}</div></div>
  <div class="dois">${campo(c + '.fundo', 'Cor do fundo', 'cor')}${campo(c + '.destaque', 'Cor dos botões', 'cor')}</div>
  <div><b>Chinelos desta marca</b>${m.produtos.map((p, j) => produto(p, `${c}.produtos.${j}`, m)).join('')}<div style="margin-top:14px">${bt('novoproduto', c + '.produtos', '+ Pôr outro chinelo', '')}</div></div>
  <div class="acoes">${bt('subir', c, 'Mover marca para cima')}${bt('descer', c, 'Mover marca para baixo')}${bt('apagar', c, 'Apagar marca', 'perigo')}</div></div></details>`;
}
function desenhar() {
  $('#painel').innerHTML = `<section class="caixa"><h2>Sua loja</h2><div class="corpo"><div class="dois">${campo('loja.nome', 'Nome da loja')}${campo('loja.whatsapp', 'WhatsApp com DDD', 'fone', 'Exemplo: 11 91234-5678')}</div>${campo('loja.frase', 'Frase de boas-vindas')}<div><b>Logo (opcional)</b>${foto('loja.logo', 'Sem logo')}</div></div></section>
  ${dados.marcas.map(marca).join('')}
  <div style="margin-bottom:28px">${bt('novamarca', 'marcas', '+ Pôr outra marca', '')}</div>
  <section class="caixa"><h2>Segurança</h2><div class="acoes">${bt('baixar', '', 'Baixar uma cópia')}${bt('abrircopia', '', 'Abrir uma cópia')}${bt('conexao', '', 'Configurar publicação')}${bt('descartar', '', 'Desfazer tudo que não publiquei', 'perigo')}</div></section>`;
}

document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? abertos.add(id) : abertos.delete(id); }, true);
document.addEventListener('input', e => {
  const {c, t} = e.target.dataset; if (!c) return;
  const v = e.target.value;
  por(c, t === 'sim' ? e.target.checked : t === 'preco' ? lerPreco(v) : t === 'numero' ? parseInt(v) || 0 : t === 'lista' ? [...new Set(v.split(',').map(x => x.trim()).filter(Boolean))] : v);
  guardar();
});
// Atualiza os títulos ao sair do campo, sem atrapalhar quem está digitando ou tocando em outro botão.
document.addEventListener('change', e => {
  const c = e.target.dataset.c; if (!c) return;
  if (e.target.dataset.t === 'preco') e.target.value = preco(pegar(c));
  const d = e.target.closest('details'); if (!d) return;
  const o = pegar(c.match(/^marcas\.\d+(\.produtos\.\d+)?/)[0]), s = d.querySelector('summary');
  s.innerHTML = `${esc(o.nome) || 'Sem nome'} <small>${o.produtos ? o.produtos.length + (o.produtos.length === 1 ? ' chinelo' : ' chinelos') : reais(o.preco) + (o.disponivel ? '' : ', em falta')}</small>`;
  if (o.produtos) d.style.setProperty('--d', hex(o.destaque));
});

const acoes = {
  foto: c => { alvoFoto = c; $('#arquivo').click(); },
  semfoto: c => { por(c, ''); por(c + 'Arquivo', ''); },
  novacor: c => pegar(c).push({nome: 'Nova cor', cor: '#1f5fa8', disponivel: true}),
  novoproduto: c => { const id = novoId(); abertos.add(id); pegar(c).push({id, nome: 'Novo chinelo', descricao: '', preco: 0, promoQtd: 0, promoPreco: 0, foto: '', disponivel: true, tamanhos: ['35/36', '37/38', '39/40', '41/42'], cores: []}); },
  novamarca: () => { const id = 'm' + novoId(), [fundo, destaque] = PALETAS[dados.marcas.length % PALETAS.length]; abertos.add(id); dados.marcas.push({id, nome: 'Nova marca', frase: '', fundo, destaque, produtos: []}); },
  paleta: (c, b) => { [pegar(c).fundo, pegar(c).destaque] = PALETAS[b.dataset.n]; },
  apagar: c => { const k = c.split('.'), i = +k.pop(), l = pegar(k.join('.')); if (!confirm(`Apagar "${l[i].nome}"?`)) return false; l.splice(i, 1); },
  subir: c => mover(c, -1), descer: c => mover(c, 1),
  baixar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], {type: 'application/json'})); a.download = `copia-da-loja-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return false; },
  abrircopia: () => { $('#copia').click(); return false; },
  conexao: () => { conectar(); return false; },
  descartar: () => { if (confirm('Voltar para o que está publicado? As mudanças não publicadas serão perdidas.')) descartar(); return false; },
};
function mover(c, d) { const k = c.split('.'), i = +k.pop(), l = pegar(k.join('.')); if (!l[i + d]) return false; [l[i], l[i + d]] = [l[i + d], l[i]]; }
async function descartar() { try { const d = await lerPublicado(); await fila; await apagarRascunho(); dados = d; desenhar(); avisar('Pronto, voltou ao que estava publicado.'); } catch { avisar('Sem internet. Nada foi mudado.'); } }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.a === 'foto') return acoes.foto(b.dataset.alvo);
  if (acoes[b.dataset.a](b.dataset.alvo, b) === false) return;
  guardar(); desenhar();
});

$('#arquivo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
    por(alvoFoto, cv.toDataURL('image/jpeg', .82)); por(alvoFoto + 'Arquivo', '');
    guardar(); desenhar(); avisar('Foto colocada.');
  } catch { avisar('Não consegui abrir essa foto. Tente outra, em JPG ou PNG.'); }
};
$('#copia').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.loja || !d.marcas.every(m => m.id && m.produtos.every(p => p.id && Array.isArray(p.cores) && Array.isArray(p.tamanhos)))) throw 0;
    if (!confirm('Trocar tudo que está no painel por esta cópia?')) return;
    dados = d; guardar(); desenhar(); avisar('Cópia aberta.');
  } catch { avisar('Este arquivo não é uma cópia da loja.'); }
};
$('#ver').onclick = async e => { e.preventDefault(); await fila; location.href = 'index.html?previa=1'; };

/* Publicação: grava fotos e catalogo.json no repositório do GitHub Pages. */
const lerConexao = () => { try { return JSON.parse(localStorage.getItem('publicacao')) || {}; } catch { return {}; } };
function conectar() {
  const c = lerConexao(), dono = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
  const pasta = location.pathname.split('/').filter(Boolean)[0];
  const repo = c.repo || (dono ? `${dono}/${pasta && !pasta.includes('.') ? pasta : location.hostname}` : '');
  $('#conexao').innerHTML = `<h2 id="tcon">Configurar publicação</h2><p style="margin-bottom:12px">Faz só uma vez em cada aparelho.</p><ol><li>Entre no <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub, na página de chaves</a>.</li><li>Em “Repository access”, escolha só o repositório da loja.</li><li>Em “Permissions”, ponha “Contents” como “Read and write”.</li><li>Crie a chave, copie e cole aqui.</li></ol>
  <form class="pilha"><label class="campo">Repositório<input name="repo" required pattern="[\\w.\\-]+/[\\w.\\-]+" placeholder="usuario/usuario.github.io" value="${esc(repo)}"></label><label class="campo">Ramo<input name="ramo" required value="${esc(c.ramo || 'main')}"></label><label class="campo">Chave<input name="chave" type="password" required autocomplete="off" value="${esc(c.chave)}"><small>Fica guardada só neste aparelho. Não use em computador dos outros.</small></label><button class="btn">Guardar</button><button type="button" class="btn claro" id="sair">Fechar</button></form>`;
  $('#sair').onclick = () => $('#conexao').close();
  $('#conexao form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); localStorage.setItem('publicacao', JSON.stringify({repo: f.get('repo').trim(), ramo: f.get('ramo').trim(), chave: f.get('chave').trim()})); $('#conexao').close(); avisar('Guardado. Agora toque em Publicar.'); };
  $('#conexao').showModal();
}
async function enviarArquivo(cx, caminho, base64, msg) {
  const url = `https://api.github.com/repos/${cx.repo}/contents/${caminho}`, headers = {Authorization: `Bearer ${cx.chave}`, Accept: 'application/vnd.github.object+json'};
  const atual = await fetch(`${url}?ref=${encodeURIComponent(cx.ramo)}`, {headers, cache: 'no-store'});
  if (!atual.ok && atual.status !== 404) throw atual.status;
  const sha = atual.ok ? (await atual.json()).sha : undefined;
  const r = await fetch(url, {method: 'PUT', headers, body: JSON.stringify({message: msg, content: base64, branch: cx.ramo, sha})});
  if (!r.ok) throw r.status;
}
function base64(t) { let s = ''; for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b); return btoa(s); }
$('#publicar').onclick = async () => {
  const cx = lerConexao(); if (!cx.chave) return conectar();
  if (!confirm('Publicar agora? Os clientes vão ver as mudanças.')) return;
  const b = $('#publicar'); b.disabled = true; b.textContent = 'Publicando…';
  $('#painel').inert = true;
  try {
    const fotos = [[dados.loja, 'logo'], ...dados.marcas.flatMap(m => m.produtos.map(p => [p, 'foto']))].filter(([o, k]) => o[k]?.startsWith('data:'));
    for (const [o, k] of fotos) if (!o[k + 'Arquivo']) {
      const nome = `fotos/${novoId()}.jpg`; await enviarArquivo(cx, nome, o[k].split(',')[1], 'Nova foto do catálogo'); o[k + 'Arquivo'] = nome; await guardar();
    }
    const fim = structuredClone(dados);
    for (const [o, k] of [[fim.loja, 'logo'], ...fim.marcas.flatMap(m => m.produtos.map(p => [p, 'foto']))]) { if (o[k + 'Arquivo']) o[k] = o[k + 'Arquivo']; delete o[k + 'Arquivo']; }
    await enviarArquivo(cx, 'catalogo.json', base64(JSON.stringify(fim, null, 1)), 'Atualiza catálogo pelo painel');
    avisar('Publicado! Em 1 a 2 minutos os clientes já veem.', 8000);
  } catch (e) {
    avisar(e === 401 || e === 403 || e === 404 ? 'O GitHub não aceitou a chave ou o repositório. Confira em “Configurar publicação”.' : 'Não consegui publicar. Suas mudanças continuam guardadas. Tente de novo.', 9000);
  } finally { b.disabled = false; b.textContent = 'Publicar'; $('#painel').inert = false; }
};

(async () => {
  try { dados = await lerRascunho().catch(() => null) || await lerPublicado(); desenhar(); }
  catch (e) { console.error(e); $('#painel').textContent = 'Não foi possível abrir o painel. Verifique a internet e tente de novo.'; }
})();
