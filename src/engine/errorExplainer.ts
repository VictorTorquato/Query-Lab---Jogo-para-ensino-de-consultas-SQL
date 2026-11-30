import { SmartError, DatabaseSchema } from '../types/sql';

export function explainError(rawError: string, sql: string, schema: DatabaseSchema): SmartError {
  const err = rawError.toLowerCase();

  // tabela não existe
  if (err.includes('no such table')) {
    const match = rawError.match(/no such table:\s*([a-zA-Z0-9_]+)/i);
    const tbl = match ? match[1] : 'informada';
    return {
      type: 'NO_SUCH_TABLE',
      title: `Tabela '${tbl}' Não Encontrada`,
      explanation: `O banco de dados não possui uma tabela com o nome '${tbl}'.`,
      suggestion: `No nó "Selecionar Dados", escolha uma das tabelas válidas: ${schema.tables.map((t) => `'${t.name}'`).join(', ')}.`,
      tip: 'Consulte o Esquema do Banco na barra lateral esquerda para verificar as tabelas disponíveis.',
    };
  }

  // coluna não existe
  if (err.includes('no such column')) {
    const match = rawError.match(/no such column:\s*([a-zA-Z0-9_\.]+)/i);
    const col = match ? match[1] : 'informada';
    return {
      type: 'NO_SUCH_COLUMN',
      title: `Coluna '${col}' Inexistente`,
      explanation: `A coluna '${col}' não existe na tabela selecionada.`,
      suggestion: 'Clique no nó "Selecionar Dados" e escolha colunas válidas da tabela atual.',
      tip: 'Se você precisa de colunas de outra tabela, adicione o nó "Juntar Tabelas".',
    };
  }

  // erro de sintaxe
  if (err.includes('syntax error')) {
    return {
      type: 'SYNTAX',
      title: 'Erro de Sintaxe no SQL',
      explanation: 'A ordem ou os operadores configurados nos nós formaram um comando SQL inválido.',
      suggestion: 'Revise os valores e operadores no nó "Filtrar Dados" ou use o botão "Organizar Nós".',
      tip: 'Valores de texto no filtro devem ser strings válidas (ex: M%).',
    };
  }

  // outros erros
  return {
    type: 'RUNTIME',
    title: 'Falha na Execução da Consulta',
    explanation: rawError,
    suggestion: 'Verifique se todas as conexões e valores dos nós estão preenchidos corretamente.',
    tip: 'Experimente clicar no botão "Organizar Nós" no topo do painel central.',
  };
}
