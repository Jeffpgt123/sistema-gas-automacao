/**
 * @file Module_REGRAS_NEGOCIO.js
 * @version 1.0 - Fundação
 * @description Motor básico de regras de negócio, projetado para integração com o dispatcher central.
 * Implementa a Fase 1 do plano de projeto.
 */

const Module_REGRAS_NEGOCIO = (function() {

  // Objeto para cache das regras, evitando leituras repetidas da planilha.
  const _cache = {
    regras: null,
    timestamp: 0,
    TTL: 0 // F1.1: determinismo — desativa cache/TTL no pipeline
  };

  /**
   * Extrai o contexto da operação a partir do evento de edição.
   * Esta função precisa ser adaptada para buscar os dados relevantes da linha.
   * @param {Object} e - O objeto de evento do onEdit/onChange.
   * @returns {Object} Um objeto com os dados da operação para avaliação das regras.
   */
  const _extrairDadosOperacao = (e) => {
    const sheet = e.range.getSheet();
    const linha = e.range.getRow();

    // Exemplo: buscando o valor da operação na coluna H (índice 8)
    // Isso deve ser ajustado conforme a estrutura real da sua aba 'OPERACOES'
    const valorDaOperacao = sheet.getRange(linha, 8).getValue(); // Coluna H
    const produtosSelecionados = e.value ? e.value.split(',').map(p => p.trim()) : [];

    return {
      valor: valorDaOperacao,
      produtos: produtosSelecionados,
      // Adicionar outros campos relevantes aqui conforme necessário para as regras
      // Ex: tipoCliente, dataProposta, etc.
    };
  };

  /**
   * Carrega as regras da planilha 'REGRAS_NEGOCIO' e as armazena em cache.
   * @returns {Array} Um array de objetos, onde cada objeto representa uma regra ativa.
   */
  const carregarRegras = () => {
    const agora = Date.now();
    // 1. Verifica se o cache é válido
    if (_cache.regras && (agora - _cache.timestamp < _cache.TTL)) {
      console.log('[REGRAS] Usando regras do cache.');
      return _cache.regras;
    }

    console.log('[REGRAS] Carregando regras da planilha...');
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('REGRAS_NEGOCIO');
    if (!sheet) {
      throw new Error('Planilha de configuração "REGRAS_NEGOCIO" não encontrada.');
    }

    const dados = sheet.getDataRange().getValues();
    const regras = [];

    // 2. Itera sobre as linhas, pulando o cabeçalho
    for (let i = 1; i < dados.length; i++) {
      const linha = dados[i];
      const regraAtiva = linha[9]; // Coluna J: Ativo

      if (regraAtiva === true) {
        try {
          regras.push({
            id: linha[0],         // Coluna A
            descricao: linha[1],  // Coluna B
            tipo: linha[2],       // Coluna C
            prioridade: linha[5], // Coluna F
            condicao: linha[6],   // Coluna G
            acao: linha[7],       // Coluna H
            // Coluna I: Parâmetros em JSON. Usa {} como fallback se a célula estiver vazia.
            parametros: JSON.parse(linha[8] || '{}')
          });
        } catch (jsonError) {
          console.error(`[REGRAS] Erro ao parsear JSON na regra ${linha[0]}: ${jsonError}`);
        }
      }
    }

    // 3. Ordena as regras por prioridade para garantir a ordem de execução
    regras.sort((a, b) => a.prioridade - b.prioridade);

    // 4. Atualiza o cache
    _cache.regras = regras;
    _cache.timestamp = agora;
    console.log(`[REGRAS] ${regras.length} regras ativas carregadas e cacheadas.`);

    return regras;
  };

  /**
   * Avalia uma string de condição no contexto dos dados da operação.
   * @param {string} condicaoString - A condição da planilha, ex: "valor > 50000".
   * @param {Object} contexto - O objeto com os dados da operação (valor, produtos, etc.).
   * @returns {boolean} True se a condição for satisfeita.
   */
  const avaliarCondicao = (condicaoString, contexto) => {
    if (!condicaoString || condicaoString.trim() === '') return true; // Condição vazia é sempre verdadeira

    // ⚠️ AVISO DE SEGURANÇA: O uso de 'new Function' é uma forma mais segura de 'eval',
    // pois não tem acesso ao escopo global, mas ainda deve ser usado com cuidado.
    // Garanta que a planilha 'REGRAS_NEGOCIO' seja editável apenas por usuários confiáveis.
    // Para uma versão final de produção, um parser de expressões customizado seria o ideal.
    try {
      const variaveis = Object.keys(contexto);
      const valores = Object.values(contexto);
      
      const condicaoFunc = new Function(...variaveis, `return ${condicaoString};`);
      return condicaoFunc(...valores);
    } catch (error) {
      console.error(`[REGRAS] Erro ao avaliar a condição "${condicaoString}": ${error.message}`);
      return false;
    }
  };

  /**
   * Modifica o objeto de estado com base na ação de uma regra.
   * @param {Object} regra - O objeto da regra a ser aplicada.
   * @param {Object} estado - O objeto de estado compartilhado da transação.
   */
  const aplicarRegra = (regra, estado) => {
    console.log(`[REGRAS] Aplicando regra: ${regra.id} - ${regra.descricao}`);
    switch (regra.acao.toLowerCase()) {
      case 'adicionar':
        const produtoParaAdicionar = regra.parametros.produto;
        if (produtoParaAdicionar && !estado.operacao.produtos.includes(produtoParaAdicionar)) {
          estado.operacao.produtos.push(produtoParaAdicionar);
          estado.modificacoes.push(`Adicionado produto: ${produtoParaAdicionar}`);
          estado.alterado = true;
        }
        break;

      case 'alertar':
        estado.alertas.push(regra.parametros.mensagem || regra.descricao);
        break;

      case 'bloquear':
        estado.alertas.push(regra.parametros.mensagem || regra.descricao);
        estado.bloqueado = true; // Flag que pode parar o processamento de outras regras
        break;
      
      // Adicionar outros casos de 'acao' aqui (remover, transformar, etc.)

      default:
        console.warn(`[REGRAS] Ação desconhecida: ${regra.acao}`);
    }
  };

  /**
   * Ponto de entrada principal do módulo, chamado pelo dispatcher (onEdit.js).
   * @param {Object} e - O objeto de evento do onEdit/onChange.
   * @returns {Object} O objeto de estado final para ser processado pelo dispatcher.
   */
  const handler = (e) => {
    try {
      // 1. PREPARAÇÃO: Criar o estado inicial da transação.
      const estado = {
        operacao: _extrairDadosOperacao(e),
        regrasAplicadas: [],
        modificacoes: [],
        alertas: [],
        bloqueado: false,
        alterado: false,
      };

      // 2. CARREGAMENTO: Obter as regras de negócio.
      const regras = carregarRegras();
      if (!regras || regras.length === 0) {
        console.log('[REGRAS] Nenhuma regra ativa para processar.');
        return null; // Retorna nulo se não há o que fazer.
      }

      // 3. PROCESSAMENTO: Iterar e aplicar as regras.
      for (const regra of regras) {
        if (estado.bloqueado) {
          console.log('[REGRAS] Processamento interrompido por uma regra de bloqueio.');
          break; // Para o processamento se uma regra anterior bloqueou a operação
        }
        if (avaliarCondicao(regra.condicao, estado.operacao)) {
          aplicarRegra(regra, estado);
          estado.regrasAplicadas.push(regra.id);
        }
      }

      // 4. RETORNO: Devolver o estado final para o dispatcher.
      // O dispatcher (onEdit.js) será responsável por aplicar as mudanças na planilha.
      return estado;

    } catch (error) {
      console.error('[REGRAS] Erro fatal no motor de regras:', error);
      return {
        sucesso: false,
        erro: error.message
      };
    }
  };

  // Interface pública do módulo.
  return {
    handler,
    info: () => ({
      nome: 'Module_REGRAS_NEGOCIO',
      versao: '1.0 - Fundação',
      regrasEmCache: _cache.regras ? _cache.regras.length : 0
    })
  };
})();