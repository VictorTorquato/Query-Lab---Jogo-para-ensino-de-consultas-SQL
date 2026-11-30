import { DatabaseSchema } from '../../types/sql';

export const rpgDatabase: DatabaseSchema = {
  id: 'rpg',
  name: 'Crônicas de Eldoria (RPG)',
  description: 'Universo de fantasia com heróis, classes, magias, itens e guildas.',
  theme: 'Fantasia & Jogos',
  tables: [
    {
      name: 'herois',
      label: 'Heróis',
      description: 'Personagens aventureiros',
      columns: [
        { name: 'id', type: 'INTEGER', isPk: true },
        { name: 'nome', type: 'TEXT' },
        { name: 'classe', type: 'TEXT' },
        { name: 'nivel', type: 'INTEGER' },
        { name: 'pontos_vida', type: 'INTEGER' },
        { name: 'guilda_id', type: 'INTEGER', isFk: true, fkTarget: { table: 'guildas', column: 'id' } },
      ],
      initialData: [
        { id: 1, nome: 'Alistair Tempest', classe: 'Mago', nivel: 42, pontos_vida: 650, guilda_id: 1 },
        { id: 2, nome: 'Valkor Escudo-de-Carvalho', classe: 'Guerreiro', nivel: 50, pontos_vida: 2100, guilda_id: 1 },
        { id: 3, nome: 'Lyra Sombra-Veloz', classe: 'Ladino', nivel: 38, pontos_vida: 890, guilda_id: 2 },
        { id: 4, nome: 'Eldrin Luz-Divina', classe: 'Clérigo', nivel: 45, pontos_vida: 1200, guilda_id: 1 },
        { id: 5, nome: 'Gorgath Lâmina-Negra', classe: 'Guerreiro', nivel: 48, pontos_vida: 1950, guilda_id: 3 },
      ],
    },
    {
      name: 'guildas',
      label: 'Guildas',
      description: 'Irmandades de heróis',
      columns: [
        { name: 'id', type: 'INTEGER', isPk: true },
        { name: 'nome', type: 'TEXT' },
        { name: 'sede', type: 'TEXT' },
        { name: 'ouro_cofre', type: 'INTEGER' },
      ],
      initialData: [
        { id: 1, nome: 'Guardiões de Valíria', sede: 'Cidadela Prateada', ouro_cofre: 45000 },
        { id: 2, nome: 'Sindicato Noturno', sede: 'Distrito das Sombras', ouro_cofre: 32000 },
        { id: 3, nome: 'Legião do Fogo Escarlate', sede: 'Pico Vulcânico', ouro_cofre: 58000 },
      ],
    },
  ],
};
