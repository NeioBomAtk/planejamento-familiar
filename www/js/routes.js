// DEFINIR DOM7 GLOBALMENTE
var $$ = Dom7;

// FUNÇÃO PARA PÁGINA CADASTRO DE NOVO MEMBRO
function initCadMembro(page) {
    var app = page.app;
    var $$ = app.$;

    // Filtro em tempo real para os inputs
    page.$el.on('input', '.member-name-input', function() {
        var val = $$(this).val();
        // Remove tudo que não é letra ou espaço
        var clean = val.replace(/[^a-zA-Záàâãéèêíïóôõöúçñ\s]/g, "");
        // Pega apenas o primeiro nome
        var firstName = clean.split(" ")[0];
        // Formata para Title Case (primeira maiúscula)
        if (firstName) {
            firstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
        }
        $$(this).val(firstName);
    });

    // Event listener para Adicionar Membro
    page.$el.on('click', '.btn-add-membro', function() {
        var nomeMasc = page.$el.find('#membro-input-1').val().trim();
        var nomeFem = page.$el.find('#membro-input-2').val().trim();

        if (!nomeMasc && !nomeFem) {
            app.dialog.alert('Por favor, digite pelo menos um nome.');
            return;
        }

        // Validação de Gênero - Masculino (Input 1)
        if (nomeMasc) {
            // Nomes masculinos raramente terminam em 'a' (exceto Luca, etc)
            if (nomeMasc.endsWith('a') && nomeMasc.toLowerCase() !== 'luca') {
                app.dialog.alert('O nome "' + nomeMasc + '" parece ser feminino. Verifique o campo selecionado.', 'Erro de Gênero', function() {
                    page.$el.find('#membro-input-1').val('');
                });
                return;
            }
        }

        // Validação de Gênero - Feminino (Input 2)
        if (nomeFem) {
            // Nomes femininos raramente terminam em 'o' ou 'ão' (exceto Conceição)
            var nF = nomeFem.toLowerCase();
            if ((nF.endsWith('o') || nF.endsWith('ão')) && nF !== 'conceição') {
                app.dialog.alert('O nome "' + nomeFem + '" parece ser masculino. Verifique o campo selecionado.', 'Erro de Gênero', function() {
                    page.$el.find('#membro-input-2').val('');
                });
                return;
            }
        }

        // Sincronizar nomes com os avatares
        if (nomeMasc) {
            page.$el.find('#membro-nome-1').text(nomeMasc);
        }
        if (nomeFem) {
            page.$el.find('#membro-nome-2').text(nomeFem);
        }

        // SALVAR NOVO(S) MEMBRO(S)
        var adicionais = localStorage.getItem('financas_membros_adicionais');
        adicionais = adicionais ? JSON.parse(adicionais) : [];

        if (nomeMasc) {
            adicionais.push({
                id: 'm-' + Date.now(), // ID único baseado em timestamp
                nome: nomeMasc,
                genero: 'masculino',
                ativo: false
            });
        }

        if (nomeFem) {
            adicionais.push({
                id: 'f-' + Date.now() + '-' + Math.floor(Math.random() * 1000), 
                nome: nomeFem,
                genero: 'feminino',
                ativo: false
            });
        }

        localStorage.setItem('financas_membros_adicionais', JSON.stringify(adicionais));

        // Mostrar alerta de sucesso
        app.dialog.alert('Novo membro cadastrado com sucesso!', 'Sucesso', function() {
            // Voltar para Home (Caminho absoluto correto conforme as rotas)
            app.views.main.router.back('/index/', { force: true });
        });

        // Limpar os campos
        page.$el.find('.member-name-input').val('');
    });
}

// FUNÇÃO PARA PÁGINA COLABORADOR
function initColaborador(page) {
    var app = page.app;
    var $$ = app.$;
    var $input = page.$el.find('#colaborador-valor');
    var $btn = page.$el.find('#btn-add-colaborador');

    // 1. CARREGAR VALOR ATUAL
    var storedCadastro = localStorage.getItem('financas_dados_cadastro');
    if (storedCadastro) {
        try {
            var dados = JSON.parse(storedCadastro);
            var colabItem = dados.find(function(i) { return i.isColab === true; });
            if (colabItem) {
                $input.val(colabItem.valor);
            }
        } catch (e) { console.error(e); }
    }

    // 2. FORMATAÇÃO
    function formatarMoeda(v) {
        if (v === undefined || v === null) return '0,00';
        var numbers = v.toString().replace(/\D/g, "");
        if (numbers === "") return "0,00";
        var cents = parseInt(numbers, 10);
        var value = (cents / 100).toFixed(2);
        var partes = value.split(".");
        partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return partes[0] + "," + partes[1];
    }

    $input.on('input', function() {
        var val = $$(this).val();
        $$(this).val(formatarMoeda(val));
    });

    // 3. SALVAR
    $btn.on('click', function() {
        var novoValor = $input.val();
        var currentData = [];
        var stored = localStorage.getItem('financas_dados_cadastro');
        if (stored) { try { currentData = JSON.parse(stored); } catch(e){} }

        var found = false;
        currentData.forEach(function(item) {
            if (item.isColab) {
                item.valor = novoValor;
                found = true;
            }
        });

        if (!found) {
            currentData.push({
                label: 'COLABORADOR', 
                valor: novoValor,
                icone: 'mdi mdi-account-group',
                isColab: true,
                isStatic: false
            });
        }

        localStorage.setItem('financas_dados_cadastro', JSON.stringify(currentData));

        app.dialog.create({
            title: 'Sucesso',
            text: 'O valor foi creditado com sucesso nas despesas da casa!',
            buttons: [
                {
                    text: 'OK',
                    bold: true
                }
            ]
        }).open();
    });
}

// FUNÇÃO PARA PÁGINA RESUMO
function initResumo(page) {
    var app = page.app;
    var $$ = app.$;

    function formatarMoeda(v) {
        if (v === undefined || v === null) return '0,00';
        var value = parseFloat(v);
        if (isNaN(value)) return '0,00';
        var partes = value.toFixed(2).split(".");
        partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return partes[0] + "," + partes[1];
    }

    function parseValor(v) {
        if (!v) return 0;
        var clean = v.replace(/[^\d,]/g, '').replace(',', '.');
        return parseFloat(clean) || 0;
    }

    function getTotalFromStorage(key) {
        var stored = localStorage.getItem(key);
        var total = 0;
        if (stored) {
            try {
                var dados = JSON.parse(stored);
                dados.forEach(function (item) {
                    total += parseValor(item.valor);
                });
            } catch (e) { console.error(e); }
        }
        return total;
    }

    // 1. OBTER DADOS
    var totalCadastro = getTotalFromStorage('financas_dados_cadastro');
    var totalPapai = getTotalFromStorage('financas_dados_papai');
    var totalMamae = getTotalFromStorage('financas_dados_mamae');
    var totalFilho = getTotalFromStorage('financas_dados_filho');
    var totalMenino = getTotalFromStorage('financas_dados_menino');
    var totalMenina = getTotalFromStorage('financas_dados_menina');

    // Valor Colaborador (Vem do cadastro, marcado como isColab)
    var valorColaborador = 0;
    var storedCadastro = localStorage.getItem('financas_dados_cadastro');
    if (storedCadastro) {
        try {
            var dados = JSON.parse(storedCadastro);
            var colab = dados.find(function(i) { return i.isColab; });
            if (colab) valorColaborador = parseValor(colab.valor);
        } catch(e){}
    }

    // O Total Geral (Saldo) é o total do cadastro - colaborador
    var totalGeral = totalCadastro - valorColaborador;

    // LÓGICA DE DIVISÃO DINÂMICA
    var divisor = 2; // Papai e Mamãe
    if (localStorage.getItem('perfil_ativo_filho') === 'true') divisor++;
    if (localStorage.getItem('perfil_ativo_menino') === 'true') divisor++;
    if (localStorage.getItem('perfil_ativo_menina') === 'true') divisor++;
    
    // Suporte para membros dinâmicos no divisor
    var adicionaisStr = localStorage.getItem('financas_membros_adicionais');
    var adicionais = adicionaisStr ? JSON.parse(adicionaisStr) : [];
    adicionais.forEach(function(m) {
        if (m.ativo === true) divisor++;
    });
    
    var shareCasa = totalGeral / divisor;

    var totalRealPapai = totalPapai + shareCasa;
    var totalRealMamae = totalMamae + shareCasa;
    
    // Totais dos filhos com share (se ativos)
    var totalRealFilho = totalFilho + (localStorage.getItem('perfil_ativo_filho') === 'true' ? shareCasa : 0);
    var totalRealMenino = totalMenino + (localStorage.getItem('perfil_ativo_menino') === 'true' ? shareCasa : 0);
    var totalRealMenina = totalMenina + (localStorage.getItem('perfil_ativo_menina') === 'true' ? shareCasa : 0);

    // 2. ATUALIZAR NOMES E INICIAIS (Fixos)
    var nomes = ['João', 'Maria', 'Gustavo', 'Menino', 'Menina'];
    var storedNomes = localStorage.getItem('financas_perfil_nomes');
    if (storedNomes) {
        try { 
            var parsed = JSON.parse(storedNomes);
            if (Array.isArray(parsed)) {
                for (var i = 0; i < 5; i++) {
                    if (parsed[i]) nomes[i] = parsed[i];
                }
            }
        } catch(e){}
    }

    function getInitial(name) {
        if (!name) return "?";
        return name.charAt(0).toUpperCase();
    }

    page.$el.find('#resumo-nome-joao').text('Total do ' + nomes[0]);
    page.$el.find('#resumo-letra-joao').text(getInitial(nomes[0]));
    page.$el.find('#resumo-nome-maria').text('Total de ' + nomes[1]);
    page.$el.find('#resumo-letra-maria').text(getInitial(nomes[1]));
    page.$el.find('#resumo-nome-gustavo').text('Total do ' + nomes[2]);
    page.$el.find('#resumo-letra-gustavo').text(getInitial(nomes[2]));
    page.$el.find('#resumo-nome-menino').text('Total do ' + nomes[3]);
    page.$el.find('#resumo-letra-menino').text(getInitial(nomes[3]));
    page.$el.find('#resumo-nome-menina').text('Total da ' + nomes[4]);
    page.$el.find('#resumo-letra-menina').text(getInitial(nomes[4]));

    // 3. ATUALIZAR VALORES NUMÉRICOS (Fixos)
    page.$el.find('#resumo-valor-total').text('R$ ' + formatarMoeda(totalGeral));
    page.$el.find('#resumo-valor-colaborador').text('R$ ' + formatarMoeda(valorColaborador));
    page.$el.find('#resumo-valor-joao').text('R$ ' + formatarMoeda(totalRealPapai));
    page.$el.find('#resumo-valor-maria').text('R$ ' + formatarMoeda(totalRealMamae));
    page.$el.find('#resumo-valor-gustavo').text('R$ ' + formatarMoeda(totalRealFilho));
    page.$el.find('#resumo-valor-menino').text('R$ ' + formatarMoeda(totalRealMenino));
    page.$el.find('#resumo-valor-menina').text('R$ ' + formatarMoeda(totalRealMenina));

    // 4. ATUALIZAR BARRAS E PORCENTAGENS (Auxiliar)
    function atualizarBarraEl($barra, $perc, valor, total) {
        var perc = total > 0 ? (valor / total) * 100 : 0;
        if (perc > 100) perc = 100;
        $barra.css('width', perc.toFixed(0) + '%');
        $perc.text(perc.toFixed(0) + '% do total');
    }

    atualizarBarraEl(page.$el.find('#resumo-barra-colaborador'), page.$el.find('#resumo-perc-colaborador'), valorColaborador, totalGeral);
    atualizarBarraEl(page.$el.find('#resumo-barra-joao'), page.$el.find('#resumo-perc-joao'), totalRealPapai, totalGeral);
    atualizarBarraEl(page.$el.find('#resumo-barra-maria'), page.$el.find('#resumo-perc-maria'), totalRealMamae, totalGeral);
    atualizarBarraEl(page.$el.find('#resumo-barra-gustavo'), page.$el.find('#resumo-perc-gustavo'), totalRealFilho, totalGeral);
    atualizarBarraEl(page.$el.find('#resumo-barra-menino'), page.$el.find('#resumo-perc-menino'), totalRealMenino, totalGeral);
    atualizarBarraEl(page.$el.find('#resumo-barra-menina'), page.$el.find('#resumo-perc-menina'), totalRealMenina, totalGeral);

    // 5. GERAÇÃO DINÂMICA DE CARTÕES PARA NOVOS MEMBROS
    var $dynamicContainer = page.$el.find('#dynamic-members-container');
    $dynamicContainer.empty();

    adicionais.forEach(function(m) {
        if (m.ativo !== true) return;

        var totalMembro = getTotalFromStorage('financas_dados_' + m.id);
        var totalRealMembro = totalMembro + shareCasa;
        var letra = getInitial(m.nome);
        var corLetra = m.genero === 'masculino' ? '#2196f3' : '#e91e63';
        var bgLetra = m.genero === 'masculino' ? '#e3f2fd' : '#fce4ec';

        var cardHtml = `
            <div class="card no-margin-horizontal"
                style="border-radius: 20px; overflow: hidden; background: white; border: none; box-shadow: 0 4px 10px rgba(0,0,0,0.05); margin-bottom: 30px !important;">
                <div class="card-content card-content-padding" style="padding: 12px 16px;">
                    <div class="display-flex justify-content-space-between align-items-center">
                        <div class="display-flex align-items-center">
                            <div style="width: 32px; height: 32px; border-radius: 50%; background: ${bgLetra}; color: ${corLetra}; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; margin-right: 12px;">
                                ${letra}</div>
                            <span style="font-size: 14px; color: #666; font-weight: 600;">Total de ${m.nome}</span>
                        </div>
                        <div style="font-size: 18px; font-weight: 800; color: #333;">R$ ${formatarMoeda(totalRealMembro)}</div>
                    </div>
                    <div style="margin-top: 10px;">
                        <div style="height: 4px; background: #f0f0f0; border-radius: 2px;">
                            <div class="dynamic-barra-${m.id}" style="height: 100%; width: 0%; background: ${corLetra}; border-radius: 2px;"></div>
                        </div>
                        <div class="text-align-right dynamic-perc-${m.id}" style="font-size: 10px; color: #999; margin-top: 4px;">0% do total</div>
                    </div>
                </div>
            </div>
        `;
        $dynamicContainer.append(cardHtml);
        atualizarBarraEl($dynamicContainer.find('.dynamic-barra-' + m.id), $dynamicContainer.find('.dynamic-perc-' + m.id), totalRealMembro, totalGeral);
    });

    // 6. VISIBILIDADE CONDICIONAL (Fixed children)
    if (localStorage.getItem('perfil_ativo_filho') === 'true') {
        page.$el.find('#card-resumo-gustavo').show();
    } else {
        page.$el.find('#card-resumo-gustavo').hide();
    }

    if (localStorage.getItem('perfil_ativo_menino') === 'true') {
        page.$el.find('#card-resumo-menino').show();
    } else {
        page.$el.find('#card-resumo-menino').hide();
    }

    if (localStorage.getItem('perfil_ativo_menina') === 'true') {
        page.$el.find('#card-resumo-menina').show();
    } else {
        page.$el.find('#card-resumo-menina').hide();
    }
}

// --- FUNÇÕES GLOBAIS DE NOMES ---

function limparEFormatarNome(v) {
  if (!v) return "";
  // Remove tudo que não é letra (incluindo números, símbolos e emojis)
  var clean = v.replace(/[^a-zA-ZáéíóúâêîôûãõçÁÉÍÓÚÂÊÎÔÛÃÕÇ ]/g, "");
  clean = clean.trim();
  if (clean.length === 0) return "";
  // Primeira letra Maiúscula, restante minúscula
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

function salvarNomesPerfil(page) {
  var app = page.app;
  var $$ = app.$;
  var pageName = page.$el.data('name');
  
  // Na página de cadastro, os nomes são herdados (Read-only)
  // Não devemos salvar para não sobrescrever os nomes customizados com os defaults (João/Maria)
  if (pageName === 'cadastro') return;

  var stored = localStorage.getItem('financas_perfil_nomes');
  var nomes = ['João', 'Maria', 'Gustavo', 'Menino', 'Menina'];
  if (stored) { 
      try { 
          var parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
              for (var i = 0; i < 5; i++) {
                  if (parsed[i]) nomes[i] = parsed[i];
              }
          }
      } catch(e){} 
  }

  if (pageName === 'papai') {
      nomes[0] = page.$el.find('.setup-name').text().trim();
  } else if (pageName === 'mamae') {
      nomes[1] = page.$el.find('.setup-name').text().trim();
  } else if (pageName === 'filho') {
      nomes[2] = page.$el.find('.setup-name').text().trim();
  } else if (pageName === 'menino') {
      nomes[3] = page.$el.find('.setup-name').text().trim();
  } else if (pageName === 'menina') {
      nomes[4] = page.$el.find('.setup-name').text().trim();
  }
  
  localStorage.setItem('financas_perfil_nomes', JSON.stringify(nomes));
}

function carregarNomesPerfil(page) {
  var app = page.app;
  var $$ = app.$;
  var pageName = page.$el.data('name');
  var stored = localStorage.getItem('financas_perfil_nomes');
  var nomes = ['João', 'Maria', 'Gustavo', 'Menino', 'Menina'];
  if (stored) { 
      try { 
          var parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
              for (var i = 0; i < 5; i++) {
                  if (parsed[i]) nomes[i] = parsed[i];
              }
          }
      } catch(e){} 
  }

  if (pageName === 'papai') {
      page.$el.find('.setup-name').text(nomes[0]);
  } else if (pageName === 'mamae') {
      page.$el.find('.setup-name').text(nomes[1]);
  } else if (pageName === 'filho') {
      page.$el.find('.setup-name').text(nomes[2]);
  } else if (pageName === 'menino') {
      page.$el.find('.setup-name').text(nomes[3]);
  } else if (pageName === 'menina') {
      page.$el.find('.setup-name').text(nomes[4]);
  } else if (pageName === 'cadastro') {
      // Página de cadastro (Casal) - Forçar atualização de ambos
      var $n = page.$el.find('.setup-name');
      if (nomes[0]) $n.eq(0).text(nomes[0]);
      if (nomes[1]) $n.eq(1).text(nomes[1]);
  }
}

function initIndex(page) {
  var app = page.app;
  var $$ = app.$;
  
  function atualizarNomesHome() {
    var stored = localStorage.getItem('financas_perfil_nomes');
    if (stored) {
      try {
        var nomes = JSON.parse(stored);
        // João / Papai
        if (nomes[0]) page.$el.find('a[href="/papai/"] .setup-name').text(nomes[0]);
        // Maria / Mamãe
        if (nomes[1]) page.$el.find('a[href="/mamae/"] .setup-name').text(nomes[1]);
        // Gustavo / Filho
        if (nomes[2]) page.$el.find('a[href="/filho/"] .setup-name').text(nomes[2]);
      } catch (e) {}
    }
  }

  atualizarNomesHome();

  // Escuta o evento de voltar para a página
  page.on('pageBeforeIn', function () {
    atualizarNomesHome();
  });
}

// Handler Global para Seleção de Membros (Mais robusto que dentro do initIndex)
$$(document).on('click', '.open-member-selection', function(e) {
    e.preventDefault();
    var app = window.app; // Usar a instância global do app
    var $$ = app.$;

    var adicionaisStr = localStorage.getItem('financas_membros_adicionais');
    var adicionais = [];
    if (adicionaisStr) {
        try {
            adicionais = JSON.parse(adicionaisStr);
            if (!Array.isArray(adicionais)) adicionais = [];
        } catch(e) { 
            console.error("Erro ao ler membros adicionais", e);
            adicionais = [];
        }
    }
    
    var customMembersHtml = '';
    adicionais.forEach(function(m) {
        var avatar = m.genero === 'masculino' ? 'img/avatar_boy.png' : 'img/avatar_menina.png';
        customMembersHtml += `
          <a href="#" class="btn-selection-item btn-select-custom" data-id="${m.id}">
              <img src="${avatar}" alt="Membro">
              <span class="btn-selection-text">${m.nome}</span>
          </a>
        `;
    });

    // 1. Obter nomes personalizados
    var storedNomes = localStorage.getItem('financas_perfil_nomes');
    var labelMenino = 'Perfil Menino';
    var labelMenina = 'Perfil Menina';
    
    if (storedNomes) {
        try {
            var parsed = JSON.parse(storedNomes);
            // Index 3 = Menino, Index 4 = Menina
            // Só substitui se for diferente do default "Menino"/"Menina" ou se quisermos mostrar sempre o nome salvo
            // O usuario pediu: "exeto quando o avatas ainda nao forem modificados (permanece Perfil Menino), 
            // no entanto ao entra no perfil... agora chamase pedro... entao... avatas de apresentaçao tambem tenham os nomes"
            
            // Lógica: Se o nome salvo for diferente de "Menino", usa o nome salvo. Caso contrário "Perfil Menino".
            if (parsed[3] && parsed[3] !== 'Menino') labelMenino = parsed[3];
            if (parsed[4] && parsed[4] !== 'Menina') labelMenina = parsed[4];
        } catch(e) {}
    }

    var selectionHtml = `
      <div class="dialog-selection-container" style="max-height: 400px; overflow-y: auto;">
          <span class="dialog-selection-title" style="color: #000000;">Selecione o Perfil</span>
          
          <!-- Membros Fixos -->
          <a href="#" class="btn-selection-item" id="btn-select-menino">
              <img src="img/avatar_menino.png" alt="Menino">
              <span class="btn-selection-text">${labelMenino}</span>
          </a>
          <a href="#" class="btn-selection-item" id="btn-select-menina">
              <img src="img/avatar_menina.png" alt="Menina">
              <span class="btn-selection-text">${labelMenina}</span>
          </a>

          <!-- Membros Dinâmicos -->
          ${customMembersHtml}
      </div>
    `;

    var selectionDialog = app.dialog.create({
        content: selectionHtml,
        buttons: [{ text: 'Fechar', color: 'red' }]
    });

    selectionDialog.open();

    // Eventos para membros fixos
    selectionDialog.$el.find('#btn-select-menino').on('click', function() {
        selectionDialog.close();
        app.views.main.router.navigate('/menino/');
    });
    selectionDialog.$el.find('#btn-select-menina').on('click', function() {
        selectionDialog.close();
        app.views.main.router.navigate('/menina/');
    });

    // Eventos para membros dinâmicos
    selectionDialog.$el.find('.btn-select-custom').on('click', function() {
        var id = $$(this).data('id');
        selectionDialog.close();
        app.views.main.router.navigate('/membro-perfil/' + id + '/');
    });
});

// FUNÇÕES AUXILIARES PARA CADASTRO
function initCadastro(page) {
  var app = page.app;
  var $$ = page.app.$; // Forma mais segura de acessar o Dom7 do F7
  
  function formatarMoeda(v) {
    if (v === undefined || v === null) return '0,00';
    // Remove TUDO que não é número
    var numbers = v.toString().replace(/\D/g, "");
    
    // Se vazio, volta para zero
    if (numbers === "") return "0,00";
    
    // Converte para centavos e depois para real com 2 casas
    var cents = parseInt(numbers, 10);
    var value = (cents / 100).toFixed(2);
    
    // Formatação BRL (Pontos para milhar, vírgula para decimal)
    var partes = value.split(".");
    partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return partes[0] + "," + partes[1];
  }

  function atualizarTotal() {
    var total = 0;
    var colaborador = 0;
    var totalPago = 0;
    var colaboradorGasto = 0;

    // Usar page.$el para garantir que pegamos os elementos da página atual
    page.$el.find('.expense-input').each(function () {
      var valInput = $$(this).val(); 
      var valLimpo = valInput.replace(/\D/g, "");
      var val = parseFloat(valLimpo) / 100 || 0;

      // Colaborador (Cadastro principal) ou Colaborador Share (Perfis)
      if ($$(this).hasClass('colaborador-input') || $$(this).hasClass('colaborador-share-valor')) {
        colaborador += val;
        // Check if Colaborador is marked as paid (spent)
        if ($$(this).closest('.expense-card').hasClass('paid')) {
            colaboradorGasto += val;
        }
      } else {
        total += val;
        if ($$(this).closest('.expense-card').hasClass('paid')) {
            totalPago += val;
        }
      }
    });

    var totalGeral = total - colaborador;
    var sinal = totalGeral < 0 ? '- ' : '';
    // Pegamos os centavos absolutos para formatar
    var centavosAbs = Math.round(Math.abs(totalGeral) * 100);
    var totalFormatado = formatarMoeda(centavosAbs.toString());
    
    // Atualiza o display do total (ID total-geral)
    var $totalDisplay = page.$el.find('#total-geral');
    if ($totalDisplay.length) {
        $totalDisplay.text(sinal + 'R$ ' + totalFormatado);
    } else {
        var $totalValor = page.$el.find('#total-valor');
        if ($totalValor.length) {
            $totalValor.text(sinal + 'R$ ' + totalFormatado);
        }
    }

    var totalPendente = (totalGeral - totalPago) + colaboradorGasto;
    var centavosAbsPendente = Math.round(Math.abs(totalPendente) * 100);
    var pendenteFormatado = formatarMoeda(centavosAbsPendente.toString());
    
    var $pendenteDisplay = page.$el.find('#total-pendente');
    if ($pendenteDisplay.length) {
        var $pendenteLabel = page.$el.find('#total-pendente-label');
        if (totalPendente < 0) {
            if ($pendenteLabel.length) $pendenteLabel.text('SOBROU:');
            $pendenteDisplay.text('+ R$ ' + pendenteFormatado);
        } else if (totalPendente === 0) {
            if ($pendenteLabel.length) $pendenteLabel.text('TUDO OK:');
            $pendenteDisplay.text('R$ 0,00');
        } else {
            if ($pendenteLabel.length) {
                var pageName = page.$el.data('name');
                $pendenteLabel.text(pageName === 'cadastro' ? 'Falta Pagar:' : 'FALTA PAGAR:');
            }
            $pendenteDisplay.text('R$ ' + pendenteFormatado);
        }
    }
  }

  // --- PERSISTÊNCIA (LOCALSTORAGE) ---
  
  // --- PERSISTÊNCIA (LOCALSTORAGE) ---
  
  function getStorageKey() {
    var pageName = page.$el.data('name');
    if (pageName === 'papai') return 'financas_dados_papai';
    if (pageName === 'mamae') return 'financas_dados_mamae';
    if (pageName === 'filho') return 'financas_dados_filho';
    if (pageName === 'menino') return 'financas_dados_menino';
    if (pageName === 'menina') return 'financas_dados_menina';
    
    // Suporte para membros dinâmicos
    if (pageName === 'membro-perfil') {
        var id = page.router.currentRoute.params.id;
        return 'financas_dados_' + id;
    }
    
    return 'financas_dados_cadastro'; // Padrão (cadastro-membro)
  }

  function salvarDados() {
    var key = getStorageKey();
    var pageName = page.$el.data('name');
    var isProfilePage = (pageName === 'papai' || pageName === 'mamae' || pageName === 'filho' || pageName === 'menino' || pageName === 'menina' || pageName === 'membro-perfil');

    var dados = [];
    
    // Iterate over all items to gather data
    page.$el.find('.expense-card').each(function() {
        var label = $$(this).find('.expense-label').text().trim();
        var valor = $$(this).find('.expense-input').val();
        var icone = $$(this).find('.expense-icon i').attr('class');
        var isColab = $$(this).find('.expense-input').hasClass('colaborador-input');
        
        // Check if item is fixed (readonly inputs)
        // Robust check: check attribute or prop
        var $input = $$(this).find('.expense-input');
        var isFixed = $input.attr('readonly') === 'readonly' || $input.prop('readOnly');
        var isPaid = $$(this).hasClass('paid');

        // Modificação: Agora salvamos TUDO (incluindo fixos) mesmo na Profile Page, 
        // APENAS para preservar o estado de isPaid (checagem de pagamento).
        // A lógica de carregarDados garante que os valores monetários destes 
        // itens fixos nunca sejam sobrepostos por esta gravação.
        
        dados.push({
            label: label,
            valor: valor,
            icone: icone,
            isColab: isColab,
            isStatic: !isColab && !isFixed,
            isPaid: isPaid
        });
    });

    localStorage.setItem(key, JSON.stringify(dados));
  }

  function carregarDados() {
    var pageName = page.$el.data('name');
    function getDivisor() {
        var divisor = 2; // Papai e Mamãe
        if (localStorage.getItem('perfil_ativo_filho') === 'true') divisor++;
        if (localStorage.getItem('perfil_ativo_menino') === 'true') divisor++;
        if (localStorage.getItem('perfil_ativo_menina') === 'true') divisor++;
        
        // Membros dinâmicos
        var adicionais = localStorage.getItem('financas_membros_adicionais');
        if (adicionais) {
            try {
                var lista = JSON.parse(adicionais);
                lista.forEach(function(m) {
                    if (m.ativo === true) divisor++;
                });
            } catch(e){}
        }
        return divisor;
    }

    function dividirValor(v) {
        var divisor = getDivisor();
        var numbers = v.toString().replace(/\D/g, "");
        var cents = parseInt(numbers, 10);
        var partCents = Math.floor(cents / divisor);
        return formatarMoeda(partCents.toString());
    }

    // --- NOVO: Inicializar Toggle de Ativação (se existir) ---
    var $toggle = page.$el.find('#toggle-perfil-ativo, #toggle-membro-ativo');
    
    // Para membros dinâmicos, a lógica de ativação e setup é diferente
    if (pageName === 'membro-perfil') {
        var memberId = page.router.currentRoute.params.id;
        var adicionaisStr = localStorage.getItem('financas_membros_adicionais');
        var adicionais = adicionaisStr ? JSON.parse(adicionaisStr) : [];
        var currentMember = adicionais.find(function(m) { return m.id === memberId; });
        
        if (currentMember) {
            // Setup UI for dynamic member
            page.$el.find('#membro-perfil-nome').text(currentMember.nome);
            var avatar = currentMember.genero === 'masculino' ? 'img/avatar_boy.png' : 'img/avatar_menina.png';
            page.$el.find('#membro-perfil-avatar').attr('src', avatar);
            
            // Set toggle state
            $toggle.prop('checked', currentMember.ativo);
        }

        if ($toggle.length) {
            $toggle.off('change').on('change', function() {
                var active = $$(this).prop('checked');
                var currentAdicionais = JSON.parse(localStorage.getItem('financas_membros_adicionais') || '[]');
                var member = currentAdicionais.find(function(m) { return m.id === memberId; });
                if (member) {
                    member.ativo = active;
                    localStorage.setItem('financas_membros_adicionais', JSON.stringify(currentAdicionais));
                }
                carregarDados();
            });
        }
    } else {
        // Perfis fixos (filho, menino, menina)
        if ($toggle.length) {
            var activeKey = 'perfil_ativo_';
            if (pageName === 'papai' || pageName === 'mamae') {
                // Pais são sempre ativos
                $toggle.prop('checked', true);
            } else {
                activeKey += pageName;
                var isActive = localStorage.getItem(activeKey) === 'true';
                $toggle.prop('checked', isActive);
                
                $toggle.off('change').on('change', function() {
                    localStorage.setItem(activeKey, $$(this).prop('checked'));
                    carregarDados();
                });
            }
        }
    }

    var isProfilePage = (pageName === 'papai' || pageName === 'mamae' || pageName === 'filho' || pageName === 'menino' || pageName === 'menina' || pageName === 'membro-perfil');
    var isUserActive = false;
    
    if (pageName === 'papai' || pageName === 'mamae') {
        isUserActive = true;
    } else if (pageName === 'membro-perfil') {
        var memberId = page.router.currentRoute.params.id;
        var adicionais = JSON.parse(localStorage.getItem('financas_membros_adicionais') || '[]');
        var m = adicionais.find(function(m) { return m.id === memberId; });
        isUserActive = m ? m.ativo : false;
    } else {
        isUserActive = (localStorage.getItem('perfil_ativo_' + pageName) === 'true');
    }

    // 1. If Profile Page, FORCE RESET fixed values to 0,00 first.
    // This clears any "ghost" values or browser cache issues.
    if (isProfilePage) {
        page.$el.find('.expense-input[readonly]').val('0,00');
        
        // Then load from Cadastro
        var storedCadastro = localStorage.getItem('financas_dados_cadastro');
        if (storedCadastro) {
            try {
                var dadosCadastro = JSON.parse(storedCadastro);
                
                // --- NOVO: Carregar valor do Colaborador para dividir ---
                var colabItem = dadosCadastro.find(function(i) { return i.isColab; });
                if (colabItem) {
                    var $shareInput = page.$el.find('.colaborador-share-valor');
                    if ($shareInput.length) {
                        var valorShare = isUserActive ? dividirValor(colabItem.valor) : '0,00';
                        $shareInput.val(valorShare);
                    }
                }

                dadosCadastro.forEach(function(item) {
                    // Match items by label
                    page.$el.find('.expense-card').each(function() {
                        var $input = $$(this).find('.expense-input');
                        var label = $$(this).find('.expense-label').text().trim();
                        
                        // If label matches and input is readonly (fixed), update value
                        if (label === item.label && ($input.attr('readonly') === 'readonly' || $input.prop('readOnly'))) {
                            var valorFinal = isUserActive ? dividirValor(item.valor) : '0,00';
                            $input.val(valorFinal);
                        }
                    });
                });
            } catch (e) { console.error("Erro loading cadastro data", e); }
        }
    } else {
        // Validation logic for newly created items (ensure they are dynamic/editable) in Cadastro
        // (Standard loading below handles this)
    }

    // 2. Load Page-Specific Data (Dynamic items or main cadastro data)
    var key = getStorageKey();
    var stored = localStorage.getItem(key);
    
    if (!stored) {
        atualizarTotal(); // Ensure total is updated even if no stored data
        return;
    }

    try {
        var dados = JSON.parse(stored);
        
        // Restore items
        dados.forEach(function(item) {
            // Logic differs slightly for Main vs Profile
            
            // Try to find existing item (Fixed items on Main Page or collaborator)
            var found = false;
            page.$el.find('.expense-card').each(function() {
                var currentLabel = $$(this).find('.expense-label').text().trim();
                if (currentLabel === item.label) {
                    // If label exists, it might be a fixed item.
                    // If we are on profile page, we NEVER overwrite fixed items with local storage data
                    // because local storage should only have dynamic items.
                    
                    var $input = $$(this).find('.expense-input');
                    var isFixed = $input.attr('readonly') === 'readonly' || $input.prop('readOnly');
                    
                    
                     // Only update if it is NOT a fixed item OR we are on the main page
                     if (!isFixed || !isProfilePage) { 
                          $input.val(item.valor);
                     }
                     if (item.isPaid) {
                         $$(this).addClass('paid');
                     } else {
                         $$(this).removeClass('paid');
                     }
                     found = true;
                }
            });

            // If not found, it's a new dynamic item. Create it.
            if (!found) {
                 var valorExibicao = item.valor;
                 // Se for página de perfil e item vindo do cadastro principal (estático no perfil)
                 // FIX: Removed incorrect division of individual items.
                 // Custom items on profile pages (stored in financas_dados_papai, etc) are INDIVIDUAL expenses.
                 // They should NOT be divided like the shared fixed expenses.
                 /*
                 if (isProfilePage && item.isStatic) {
                     if (pageName === 'papai' || pageName === 'mamae' || pageName === 'membro-perfil') {
                         valorExibicao = isUserActive ? dividirValor(item.valor) : '0,00';
                     } else {
                         valorExibicao = '0,00';
                     }
                 }
                 */

                 var novoHtml = `
                    <div class="expense-card">
                        <div class="expense-icon">
                            <i class="${item.icone}"></i>
                        </div>
                        <div class="expense-info">
                            <span class="expense-label">${item.label}</span>
                        </div>
                        <div class="expense-value-row">
                            <span class="currency-symbol">R$</span>
                            <input type="text" class="expense-input ${item.isColab ? 'colaborador-input' : ''}" placeholder="0,00" value="${valorExibicao}" inputmode="numeric" pattern="[0-9]*" ${item.isStatic ? 'readonly' : ''}>
                        </div>
                        <button class="btn-remove-square" title="Remover">
                            <i class="mdi mdi-trash-can-outline"></i>
                        </button>
                    </div>
                `;
                
                // Insere antes do colaborador se existir, senão no final da lista
                var $colabMain = page.$el.find('#card-colaborador'); // Para cadastro principal
                var $colabShare = page.$el.find('#card-colaborador-share'); // Para perfis
                
                var $novoHtml = $$(novoHtml);
                if (item.isPaid) {
                    $novoHtml.addClass('paid');
                }

                if ($colabMain.length && !item.isColab) { 
                    $novoHtml.insertBefore($colabMain);
                } else if ($colabShare.length) {
                    $novoHtml.insertBefore($colabShare);
                } else {
                    page.$el.find('.expenses-list').append($novoHtml);
                }
            }
        });
        
        // ADD TICK BUTTONS Se não existirem
        page.$el.find('.expense-card').each(function() {
             if ($$(this).find('.btn-tick').length === 0) {
                  $$(this).prepend('<button class="btn-tick"><i class="mdi"></i></button>');
             }
        });

        atualizarTotal();
    } catch(e) {
        console.error("Erro ao carregar dados", e);
    }
  }

  // --- EVENTOS ---

  // Botão Salvar Principal
  page.$el.find('.btn-save-main').on('click', function(e) {
    e.preventDefault();
    salvarDados();
    salvarNomesPerfil(page); // Salva também o nome caso tenha sido editado
    app.dialog.alert('Lista salva com sucesso!', 'Sucesso');
  });

  // Botão Remover Item
  // Evento delegado para remover itens (novo e static)
  page.$el.on('click', '.btn-remove-square', function() {
    var $card = $$(this).closest('.expense-card');
    var labelText = $card.find('.expense-label').text().trim();
    
    // Confirmação
    app.dialog.confirm(`Deseja realmente remover o item "${labelText}"?`, 'Confirmar Remoção', function() {
        $card.remove();
        atualizarTotal();
        salvarDados();
        app.dialog.alert('Item excluído com sucesso!', 'Sucesso');
    });
  });

  // Toggle tick (marcar/desmarcar como pago)
  page.$el.on('click', '.btn-tick', function() {
      var $card = $$(this).closest('.expense-card');
      if ($card.hasClass('paid')) {
          $card.removeClass('paid');
      } else {
          $card.addClass('paid');
      }
      atualizarTotal();
      salvarDados();
  });

  // Seleção robusta ao focar/clicar
  function selecionarTudo(el) {
    setTimeout(function() {
        if (el.setSelectionRange) {
            el.setSelectionRange(0, 9999);
        } else if (el.select) {
            el.select();
        }
    }, 150);
  }

  // Evento delegado para funcionar com itens novos
  page.$el.on('focus click', '.expense-input', function (e) {
    selecionarTudo(this);
    // Impede que o mouseup limpe a seleção em alguns navegadores
    $$(this).one('mouseup', function(e) {
        e.preventDefault();
    });
  });

  page.$el.on('blur', '.expense-input', function () {
    var val = $$(this).val();
    $$(this).val(formatarMoeda(val));
    atualizarTotal();
    salvarDados(); // Auto-salva ao mudar valor
  });

  page.$el.on('input', '.expense-input', function () {
    // Máscara agressiva em tempo real
    var val = $$(this).val();
    $$(this).val(formatarMoeda(val));
    atualizarTotal();
  });

  // --- EMOJI FILTER ---
  page.$el.on('input', '#new-item-name', function() {
    var val = $$(this).val();
    // Regex to remove emojis and symbols, keeping only text, numbers and basic punctuation
    // This is a broad regex for emojis
    var clean = val.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}]/gu, '');
    if (val !== clean) {
        $$(this).val(clean);
    }
  });

  // --- ADICIONAR NOVO ITEM ---
  
  page.$el.find('#btn-confirmar-novo').on('click', function () {
    var $inputName = page.$el.find('#new-item-name');
    var nome = $inputName.val().trim();

    if (!nome || nome === "Adicionar Item") {
      app.dialog.alert('Por favor, digite um nome para o item.', 'Atenção');
      return;
    }

    // Verificar Duplicidade
    var existe = false;
    page.$el.find('.expense-label').each(function() {
        if ($$(this).text().trim().toUpperCase() === nome.toUpperCase()) {
            existe = true;
        }
    });

    if (existe) {
        app.dialog.alert(`O item "${nome}" já existe na lista.`, 'Item Duplicado', function() {
            // Callback ao fechar o alerta: focar no campo para o usuário corrigir
            var $input = page.$el.find('#new-item-name');
            $input.val(''); // Limpa para forçar nova digitação
            $input.focus();
        });
        return;
    }

    // Configuração explícita do diálogo para evitar falhas de callback
    app.dialog.create({
        title: 'Confirmação',
        text: `Deseja adicionar o item "${nome}" à lista?`,
        buttons: [
            {
                text: 'Cancelar',
                onClick: function() {
                    // Nada a fazer
                }
            },
            {
                text: 'Sim',
                bold: true,
                onClick: function() {
                    // CÓDIGO DE ADIÇÃO
                    var novoHtml = `
                        <div class="expense-card">
                            <button class="btn-tick"><i class="mdi"></i></button>
                            <div class="expense-icon">
                                <i class="mdi mdi-tag-outline"></i>
                            </div>
                            <div class="expense-info">
                                <span class="expense-label" contenteditable="true">${nome.toUpperCase()}</span>
                            </div>
                            <div class="expense-value-row">
                                <span class="currency-symbol">R$</span>
                                <input type="text" class="expense-input" placeholder="0,00" value="0,00" inputmode="numeric" pattern="[0-9]*">
                            </div>
                            <button class="button button-fill btn-remove-square" style="background: #ff5252; padding: 0; width: 28px; height: 28px; min-width: 28px; border-radius: 6px;" title="Remover">
                                <i class="mdi mdi-trash-can-outline" style="font-size: 16px;"></i>
                            </button>
                        </div>
                    `;

                    // Inserir antes do colaborador
                    var $colabMain = page.$el.find('#card-colaborador');
                    var $colabShare = page.$el.find('#card-colaborador-share');
                    if ($colabMain.length) {
                        $$(novoHtml).insertBefore($colabMain);
                    } else if ($colabShare.length) {
                        $$(novoHtml).insertBefore($colabShare);
                    } else {
                        page.$el.find('.expenses-list').append(novoHtml);
                    }

                    // Limpa e fecha teclado
                    $inputName.val('');
                    $inputName.blur();
                    
                    // Atualiza total e salva
                    atualizarTotal();
                    salvarDados();
                }
            }
        ]
    }).open();
  });
  
  // Tecla Enter no campo de nome
  page.$el.find('#new-item-name').on('keypress', function(e) {
      if (e.which === 13) {
          e.preventDefault();
          page.$el.find('#btn-confirmar-novo').trigger('click');
      }
  });

  // --- EDITAR NOMES DO PERFIL ---
  page.$el.on('click', '.setup-avatar-wrapper', function() {
    var pageName = page.$el.data('name');
    if (pageName === 'cadastro') return; // Nomes na página cadastro são herdados, não editáveis
    
    var $nameSpan = $$(this).find('.setup-name');
    var currentName = $nameSpan.text().trim();

    // Usando dialog.create para maior controle (input vazio e fechamento explícito)
    app.dialog.create({
        title: 'Editar Nome',
        text: 'Digite o novo nome:',
        content: '<div class="dialog-input-field item-input"><div class="item-input-wrap"><input type="text" class="dialog-input" style="width:100%; height:30px; margin-top:10px; border:1px solid #ddd; padding:5px; border-radius:5px;" placeholder="' + currentName + '"></div></div>',
        buttons: [
            {
                text: 'Cancelar',
                onClick: function() {
                    // Fecha automaticamente
                }
            },
            {
                text: 'Sim',
                bold: true,
                onClick: function(dialog, e) {
                    var newName = dialog.$el.find('.dialog-input').val();
                    dialog.close(); // FECHA IMEDIATAMENTE antes de qualquer outra ação
                    
                    var cleanedName = limparEFormatarNome(newName);
                    if (cleanedName && cleanedName.length > 0) {
                        $nameSpan.text(cleanedName);
                        salvarNomesPerfil(page);
                        
                        // Pequeno delay para o toast não conflitar com o fechamento do dialog
                        setTimeout(function() {
                            app.dialog.toast.create({
                                text: 'Nome atualizado!',
                                position: 'center',
                                closeTimeout: 1500
                            }).open();
                        }, 300);
                    }
                }
            }
        ],
        on: {
            opened: function(dialog) {
                dialog.$el.find('.dialog-input').focus();
            }
        }
    }).open();
  });

  // --- REMOVER MEMBRO (DINÂMICO) ---
  page.$el.on('click', '#btn-remover-membro', function() {
    var id = page.router.currentRoute.params.id;
    if (!id) return;

    app.dialog.create({
        title: 'Remover Membro',
        text: 'Tem certeza que deseja remover este membro? Todos os dados de despesas dele serão excluídos permanentemente.',
        buttons: [
            {
                text: 'Cancelar',
                onClick: function() {
                    // Apenas fecha o dialog sem fazer nada
                }
            },
            {
                text: 'Sim',
                bold: true,
                onClick: function() {
                    // 1. Remover da lista de adicionais
                    var adicionaisStr = localStorage.getItem('financas_membros_adicionais');
                    if (adicionaisStr) {
                        try {
                            var adicionais = JSON.parse(adicionaisStr);
                            var novosAdicionais = adicionais.filter(function(m) { return m.id !== id; });
                            localStorage.setItem('financas_membros_adicionais', JSON.stringify(novosAdicionais));
                        } catch(e) { console.error(e); }
                    }

                    // 2. Remover dados de despesas específicos
                    localStorage.removeItem('financas_dados_' + id);

                    // 3. Mostrar mensagem de sucesso
                    app.dialog.alert('Membro removido com sucesso!', 'Sucesso', function() {
                        // 4. Voltar para Home após fechar o alerta
                        app.views.main.router.navigate('/index/', { reloadCurrent: true, ignoreCache: true });
                    });
                }
            }
        ]
    }).open();
  });

  // Carregamento inicial
  carregarDados();
  carregarNomesPerfil(page);
  atualizarTotal();

  // Garante atualização ao voltar para a página (Importante para herança do Cadastro)
  page.on('pageBeforeIn', function() {
    carregarNomesPerfil(page);
  });
}

//INICIALIZAÇÃO DO F7 QUANDO DISPOSITIVO ESTÁ PRONTO
document.addEventListener('deviceready', onDeviceReady, false);
var app = new Framework7({
  // App root element
  el: '#app',
  // App Name
  name: 'My App',
  // App id
  id: 'com.myapp.test',
  // Disable swipe panel
  panel: {
    swipe: false,
  },
  dialog: {
    buttonOk: 'Sim',
    buttonCancel: 'Cancelar',
  },
  // Add default routes
  routes: [
    {
      path: '/index/',
      url: 'index.html',
      animate: false,
      on: {
        pageInit: function (event, page) {
          initIndex(page);
        }
      }
    },
    {
      path: '/cadastro-casal/',
      url: 'cadastro.html',
      options: {
        context: {
          tipo: 'Casal'
        }
      },
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/cadastro-membro/',
      url: 'cad-membro.html',
      on: {
        pageInit: function (event, page) {
          initCadMembro(page);
        }
      }
    },
    {
      path: '/papai/',
      url: 'papai.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/mamae/',
      url: 'mamae.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/filho/',
      url: 'filho.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/menino/',
      url: 'menino.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/menina/',
      url: 'menina.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/membro-perfil/:id/',
      url: 'membro-dinamico.html',
      on: {
        pageInit: function (event, page) {
          initCadastro(page);
        }
      }
    },
    {
      path: '/resumo/',
      url: 'resumo.html',
      on: {
        pageInit: function (event, page) {
          initResumo(page);
        }
      }
    },
    {
      path: '/colaborador/',
      url: 'colaborador.html',
      on: {
        pageInit: function (event, page) {
          initColaborador(page);
        }
      }
    },
  ],
  // ... other parameters
});

//Para testes direto no navegador
var mainView = app.views.create('.view-main', { url: '/index/' });

function onDeviceReady() {
  //Quando estiver rodando no celular
  //var mainView = app.views.create('.view-main', { url: '/index/' });

  //COMANDO PARA "OUVIR" O BOTAO VOLTAR NATIVO DO ANDROID 	
  document.addEventListener("backbutton", function (e) {

    if (mainView.router.currentRoute.path === '/index/') {
      e.preventDefault();
      app.dialog.confirm('Deseja sair do aplicativo?', function () {
        navigator.app.exitApp();
      });
    } else {
      e.preventDefault();
      mainView.router.back({ force: true });
    }
  }, false);

}
