import { Badge } from '../types/game';

export const allBadges: Badge[] = [
  {
    id: 'first_query',
    title: 'Primeira Consulta',
    description: 'Executou sua primeira consulta SQL com sucesso!',
    icon: '🚀',
  },
  {
    id: 'filter_master',
    title: 'Mestre dos Filtros',
    description: 'Dominou o uso do WHERE com operadores relacionais e LIKE.',
    icon: '⚡',
  },
  {
    id: 'join_expert',
    title: 'Mestre das Junções',
    description: 'Conectou múltiplas tabelas com INNER JOIN e chaves estrangeiras.',
    icon: '🔗',
  },
  {
    id: 'speed_demon',
    title: 'Velocidade Máxima',
    description: 'Executou uma consulta no SQLite WASM em menos de 5 milissegundos.',
    icon: '⚡',
  },
  {
    id: 'perfectionist',
    title: 'Perfeccionista',
    description: 'Conquistou 3 estrelas em uma fase sem usar nenhuma dica.',
    icon: '⭐',
  },
];
