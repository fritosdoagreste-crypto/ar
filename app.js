(() => {
const app = document.querySelector('#app');
const OFERTAS = {
  1: { nome: '1 unidade ClimaLume 3 em 1', preco: 189.90 },
  2: { nome: 'Kit com 2 ClimaLume + 2 brindes', preco: 359.90 }
};
const TITULOS = { materia: 'ClimaLume 3 em 1 | Publicidade', loja: 'ClimaLume 3 em 1 | Ofertas', checkout: 'ClimaLume | Compra' };
const FRETES = { PAC: 16.98, SEDEX: 32.57 };
const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const $ = s => app.querySelector(s);
let atual = '';
history.scrollRestoration = 'manual';

// Rola até o ponto certo e corrige se imagens ou fontes carregarem depois e empurrarem a tela
let soltar = () => {};
function focar(el, block = 'start') {
  soltar();
  const ir = () => el.isConnected && el.scrollIntoView({ behavior: 'instant', block });
  const obs = new ResizeObserver(ir);
  const toques = ['touchstart', 'wheel', 'mousedown', 'keydown'];
  soltar = () => { obs.disconnect(); clearTimeout(limite); toques.forEach(n => removeEventListener(n, soltar)); };
  const limite = setTimeout(() => soltar(), 3000);
  toques.forEach(n => addEventListener(n, soltar, { passive: true }));
  obs.observe(app);
  ir();
}

// Cronômetro de 10 minutos (continua de onde parou se a página for recarregada)
let fim = 0;
function relogio() {
  const el = $('#timer');
  if (!el) return;
  const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
  const texto = s ? `Finalize sua compra em <strong>${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}</strong>` : '<strong>Finalize sua compra agora para garantir o desconto.</strong>';
  if (el.innerHTML !== texto) el.innerHTML = texto;
}
function iniciarRelogio() {
  if (!fim) {
    try { fim = Number(sessionStorage.getItem('fim')); } catch {}
    if (!fim) fim = Date.now() + 10 * 60 * 1000;
    try { sessionStorage.setItem('fim', fim); } catch {}
  }
  relogio();
}
setInterval(relogio, 500);

function render() {
  let [rota, alvo] = location.hash.slice(1).split('/');
  if (!TITULOS[rota]) rota = 'materia';
  const chave = rota === 'checkout' ? rota + alvo : rota;
  if (chave !== atual) {
    atual = chave;
    for (const r in TITULOS) document.querySelector('#css-' + r).media = r === rota ? 'all' : 'not all';
    document.title = TITULOS[rota];
    app.replaceChildren(document.querySelector('#t-' + rota).content.cloneNode(true));
    if (rota === 'loja') loja();
    if (rota === 'checkout') { checkout(OFERTAS[alvo] ? alvo : '1'); iniciarRelogio(); }
    scrollTo({ top: 0, behavior: 'instant' });
  }
  const secao = rota !== 'checkout' && alvo && document.getElementById(alvo);
  if (secao) focar(secao);
  else soltar();
}

function loja() {
  const foto = $('.product-photo');
  const minis = app.querySelectorAll('.gallery button');
  minis.forEach((b, i) => b.onclick = () => {
    minis.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    foto.src = b.querySelector('img').src;
    foto.alt = b.dataset.description;
    foto.parentElement.dataset.view = i ? 'galeria' : 'principal';
  });
  $('.photo-zoom').onclick = () => {
    $('#foto-detalhe').src = foto.src;
    $('#foto-detalhe').alt = foto.alt;
    $('#foto-ampliada').showModal();
  };
}

function checkout(id) {
  const o = OFERTAS[id];
  $('#ck-img').src = document.querySelector('#t-loja').content.querySelectorAll('.offer-photo img')[id - 1].getAttribute('src');
  $('#ck-nome').textContent = o.nome;
  $('#ck-preco').textContent = $('#s-prod').textContent = real(o.preco);
  let servico = '', total = o.preco;
  const resumo = () => {
    total = Math.round((o.preco + (FRETES[servico] || 0)) * 100) / 100;
    $('#s-frete').textContent = servico ? `${servico}: ${real(FRETES[servico])}` : 'Informe o CEP';
    $('#s-total').textContent = real(total);
    $('#ck-result').hidden = true;
  };
  resumo();
  const f = $('#ck-form');
  const mascara = (nome, fn) => f.elements[nome].oninput = e => e.target.value = fn(e.target.value.replace(/\D/g, ''));
  mascara('cpf', v => v.slice(0, 11).replace(/(\d{3})(?=\d)/, '$1.').replace(/(\d{3})(?=\d)/, '$1.').replace(/(\d{3})(?=\d{1,2}$)/, '$1-'));
  mascara('fone', v => v.slice(0, 11).replace(/^(\d{2})(?=\d)/, '($1) ').replace(/(\d{5})(?=\d)/, '$1-'));
  mascara('cep', v => v.slice(0, 8).replace(/^(\d{5})(?=\d)/, '$1-'));
  const semFrete = texto => {
    servico = '';
    $('#fretes').innerHTML = `<p class="hint">${texto}</p>`;
    resumo();
  };
  const mostraFretes = () => {
    $('#fretes').innerHTML = Object.entries(FRETES).map(([nome, v]) =>
      `<label class="pay"><input type="radio" name="frete" value="${nome}" required><img class="frete-logo" src="img/correios.png" alt="Correios"><span>${nome}</span><strong>${real(v)}</strong></label>`).join('');
    $('#fretes').querySelectorAll('input').forEach(i => i.onchange = () => { servico = i.value; resumo(); });
  };
  let ultimoCep = '';
  f.elements.cep.addEventListener('input', async () => {
    const cep = f.elements.cep.value.replace(/\D/g, '');
    if (cep === ultimoCep) return;
    ultimoCep = cep;
    if (cep.length !== 8) return semFrete('Digite o CEP para ver as opções de frete.');
    semFrete('Buscando CEP…');
    let d = {};
    try { d = await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json(); } catch {}
    if (cep !== ultimoCep) return;
    if (d.erro) return semFrete('CEP não encontrado. Confira os números.');
    for (const [campo, v] of [['rua', d.logradouro], ['bairro', d.bairro], ['cidade', d.localidade], ['uf', d.uf]]) if (v) f.elements[campo].value = v;
    mostraFretes();
    resumo();
  });
  const usaCartao = () => f.elements.pag.value === 'cartao';
  const campo = i => $('#' + i).value.trim();
  const so = v => v.replace(/\D/g, '');
  $('#c-num').oninput = e => e.target.value = so(e.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
  $('#c-val').oninput = e => e.target.value = so(e.target.value).slice(0, 4).replace(/^(\d{2})(?=\d)/, '$1/');
  $('#c-cvv').oninput = e => e.target.value = so(e.target.value).slice(0, 4);
  f.querySelectorAll('input[name=pag]').forEach(i => i.onchange = () => {
    $('#cartao').hidden = !usaCartao();
    $('#cartao').querySelectorAll('input').forEach(x => x.required = usaCartao());
    $('#ck-result').hidden = true;
  });

  // Criptografa o cartão no navegador; os dados do cartão nunca passam pelo nosso servidor
  async function tokenizar(d) {
    const { publicKey } = await (await fetch('/api/chave')).json();
    if (!publicKey || !window.FastSoft) throw new Error('Pagamento com cartão indisponível no momento.');
    await FastSoft.setPublicKey(publicKey);
    const [mes, ano] = campo('c-val').split('/');
    const cartao = { number: so(campo('c-num')), holderName: campo('c-nome'), expMonth: mes, expYear: '20' + ano, cvv: campo('c-cvv') };
    if (await FastSoft.isThreeDSEnabled()) {
      const { cvv, ...semCvv } = cartao;
      await FastSoft.initializeThreeDS({ amount: Math.round(total * 100), currency: 'BRL', installments: 1, card: semCvv });
      await FastSoft.authenticateThreeDS({
        customer: { name: d.nome, email: d.email, phoneNumber: so(d.fone) },
        address: { street: d.rua, streetNumber: d.numero, complement: d.compl || 'N/A', zipCode: d.cep, neighborhood: d.bairro, city: d.cidade, state: d.uf.toUpperCase(), country: 'BR' }
      });
      await FastSoft.finalizeThreeDS();
    }
    return FastSoft.encrypt(cartao);
  }

  const APROVADO = ['PAID', 'AUTHORIZED'], FALHOU = ['REFUSED', 'CANCELED'];
  const aviso = (titulo, texto) => { $('#ck-result').innerHTML = `<h2>${titulo}</h2><p>${texto}</p>`; };

  function acompanhar(pedido) {
    const marca = $('#ck-result').firstElementChild;
    const timer = setInterval(async () => {
      if (!marca.isConnected) return clearInterval(timer);
      try {
        const { status } = await (await fetch('/api/status?id=' + encodeURIComponent(pedido))).json();
        if (APROVADO.includes(status)) { clearInterval(timer); aviso('Pagamento confirmado', 'Recebemos seu pedido e vamos preparar o envio pelos Correios.'); }
        if (FALHOU.includes(status)) { clearInterval(timer); aviso('Pagamento não concluído', 'Gere um novo pedido para tentar de novo.'); }
      } catch {}
    }, 5000);
  }

  f.onsubmit = async e => {
    e.preventDefault();
    const r = $('#ck-result'), botao = f.querySelector('button[type=submit]');
    r.hidden = false;
    if (!servico) { aviso('Escolha o frete', 'Informe o CEP e selecione PAC ou SEDEX.'); return r.scrollIntoView({ behavior: 'smooth' }); }
    const d = Object.fromEntries(new FormData(f));
    botao.disabled = true;
    botao.textContent = 'Processando…';
    try {
      const corpo = { ...d, oferta: id, pagamento: d.pag, token: d.pag === 'cartao' ? await tokenizar(d) : undefined };
      const resposta = await fetch('/api/pagamento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const p = await resposta.json();
      if (!resposta.ok) throw new Error(p.erro);
      if (d.pag === 'pix') {
        if (!p.pix) throw new Error('O código Pix não foi gerado. Tente novamente.');
        r.innerHTML = `<h2>Pague com Pix: ${real(total)}</h2><div id="qr"></div><textarea readonly rows="3" id="pix-code"></textarea><button type="button" class="buy" id="copiar">Copiar código Pix</button><p class="hint">A confirmação aparece aqui depois do pagamento.</p>`;
        $('#pix-code').value = p.pix;
        if (window.QRCode) new QRCode($('#qr'), { text: p.pix, width: 208, height: 208, correctLevel: QRCode.CorrectLevel.M });
        $('#copiar').onclick = async ev => {
          try { await navigator.clipboard.writeText(p.pix); ev.target.textContent = 'Código copiado'; }
          catch { $('#pix-code').select(); }
        };
        botao.disabled = false;
        botao.textContent = 'Finalizar pedido';
        document.activeElement?.blur();
        acompanhar(p.id);
        return focar(r, 'center');
      } else if (APROVADO.includes(p.status)) aviso('Pagamento aprovado', 'Recebemos seu pedido e vamos preparar o envio pelos Correios.');
      else if (FALHOU.includes(p.status)) aviso('Cartão recusado', 'Confira os dados, tente outro cartão ou pague com Pix.');
      else { aviso('Pagamento em análise', 'Aguarde a confirmação nesta tela.'); acompanhar(p.id); }
    } catch (erro) {
      aviso('Não deu certo', '');
      r.querySelector('p').textContent = erro.message || 'Tente novamente em instantes.';
    }
    botao.disabled = false;
    botao.textContent = 'Finalizar pedido';
    r.scrollIntoView({ behavior: 'smooth' });
  };
}
addEventListener('hashchange', render);
// Tocar de novo no mesmo botão também leva até a seção
addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (link && link.getAttribute('href') === location.hash) { e.preventDefault(); render(); }
});
render();
})();
