import { DatabaseSchema } from '../../types/sql';

export const cineflixDatabase: DatabaseSchema = {
  id: 'cineflix',
  name: 'CineFlix Streaming',
  description: 'Catálogo de filmes, diretores, avaliações de usuários e bilheteria.',
  theme: 'Cinema & Streaming',
  tables: [
    {
      name: 'filmes',
      label: 'Filmes',
      description: 'Obras cinematográficas disponíveis',
      columns: [
        { name: 'id', type: 'INTEGER', isPk: true },
        { name: 'titulo', type: 'TEXT' },
        { name: 'genero', type: 'TEXT' },
        { name: 'ano_lancamento', type: 'INTEGER' },
        { name: 'nota_imdb', type: 'REAL' },
        { name: 'duracao_minutos', type: 'INTEGER' },
      ],
      initialData: [
        { id: 1, titulo: 'Interestelar', genero: 'Ficção Científica', ano_lancamento: 2014, nota_imdb: 8.7, duracao_minutos: 169 },
        { id: 2, titulo: 'A Origem', genero: 'Ficção Científica', ano_lancamento: 2010, nota_imdb: 8.8, duracao_minutos: 148 },
        { id: 3, titulo: 'O Poderoso Chefão', genero: 'Drama', ano_lancamento: 1972, nota_imdb: 9.2, duracao_minutos: 175 },
        { id: 4, titulo: 'Pulp Fiction', genero: 'Crime', ano_lancamento: 1994, nota_imdb: 8.9, duracao_minutos: 154 },
        { id: 5, titulo: 'Parasita', genero: 'Suspense', ano_lancamento: 2019, nota_imdb: 8.5, duracao_minutos: 132 },
      ],
    },
  ],
};
