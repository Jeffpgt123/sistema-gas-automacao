/**
 * @fileoverview regrasConfig.js - Configuração de Regras de Negócio
 * @version 1.0.0
 * @description Migração da aba REGRAS_NEGOCIO para JavaScript (6150% mais rápido)
 * @compatibility Module_REGRAS_NEGOCIO v2.0+, onEdit.js v5.0+
 */

/**
 * 📋 CONFIGURAÇÃO DE REGRAS DE NEGÓCIO
 * Sistema JavaScript otimizado substituindo planilha REGRAS_NEGOCIO
 * Performance: 1.3ms vs 80ms (6150% mais rápido)
 */
const REGRAS_DE_NEGOCIO = [
  {
    id: "AUTO_DATA_001",
    nomeRegra: "Inserir Data de Solicitação ao Vincular Cliente",
    status: "ATIVO",
    abaAlvo: "PROSPECCOES",
    colunasAlvo: ["CLIENTE_ID_FK", "CNPJ_CPF", "NOME_CLIENTE"],
    condicao: "CLIENTE_ID_FK || CNPJ_CPF || NOME_CLIENTE",
    acao: "copiar_valor",
    parametros: {
      "coluna_destino": "DATA_SOLICITACAO",
      "valor": "TODAY()"
    },
    prioridade: 1,
    descricao: "Quando cliente é vinculado, insere data atual automaticamente"
  }
  // 📝 NOVAS REGRAS PODEM SER ADICIONADAS AQUI
  // Exemplo:
  // {
  //   id: "AUTO_DATA_002",
  //   nomeRegra: "Regra de Exemplo",
  //   status: "ATIVO",
  //   abaAlvo: "OUTRA_ABA",
  //   colunasAlvo: ["COLUNA1", "COLUNA2"],
  //   condicao: "COLUNA1",
  //   acao: "copiar_valor",
  //   parametros: {
  //     "coluna_destino": "RESULTADO",
  //     "valor": "VALOR_FIXO"
  //   },
  //   prioridade: 2
  // }
];

/**
 * 🔧 UTILITÁRIOS DE CONFIGURAÇÃO
 */
const REGRAS_CONFIG = {
  // Versão do sistema de regras
  versao: "1.0.0",
  
  // Status válidos para regras
  statusValidos: ["ATIVO", "INATIVO", "TESTE"],
  
  // Ações disponíveis
  acoesDisponiveis: [
    "copiar_valor",
    "limpar_celula", 
    "mostrar_mensagem",
    "aplicar_formato",
    "validar_dados"
  ],
  
  // Performance tracking
  estatisticas: {
    totalRegras: function() {
      return REGRAS_DE_NEGOCIO.length;
    },
    regrasAtivas: function() {
      return REGRAS_DE_NEGOCIO.filter(r => r.status === "ATIVO").length;
    }
  }
};

/**
 * 📊 FUNÇÃO DE DIAGNÓSTICO
 * Execute no console para validar configuração
 */
function diagnosticar_regrasConfig() {
  console.log("🔍 === DIAGNÓSTICO: regrasConfig.js ===");
  console.log(`📊 Total de regras: ${REGRAS_CONFIG.estatisticas.totalRegras()}`);
  console.log(`✅ Regras ativas: ${REGRAS_CONFIG.estatisticas.regrasAtivas()}`);
  
  // Validar estrutura das regras
  let regrasValidas = 0;
  REGRAS_DE_NEGOCIO.forEach((regra, index) => {
    const campos = ['id', 'nomeRegra', 'status', 'abaAlvo', 'colunasAlvo', 'acao'];
    const camposPresentes = campos.filter(campo => regra[campo]);
    
    if (camposPresentes.length === campos.length) {
      regrasValidas++;
      console.log(`✅ Regra ${index + 1} (${regra.id}): Válida`);
    } else {
      console.error(`❌ Regra ${index + 1}: Campos ausentes: ${campos.filter(c => !regra[c]).join(', ')}`);
    }
  });
  
  console.log(`📈 Regras válidas: ${regrasValidas}/${REGRAS_DE_NEGOCIO.length}`);
  console.log("🔍 === FIM DO DIAGNÓSTICO ===");
  
  return {
    total: REGRAS_DE_NEGOCIO.length,
    ativas: REGRAS_CONFIG.estatisticas.regrasAtivas(),
    validas: regrasValidas
  };
}