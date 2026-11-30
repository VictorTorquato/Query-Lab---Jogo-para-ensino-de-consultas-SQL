import { DatabaseSchema } from '../../types/sql';
import { ecommerceDatabase } from './ecommerce';
import { cineflixDatabase } from './cineflix';
import { rpgDatabase } from './rpg';

export const allDatabases: Record<string, DatabaseSchema> = {
  ecommerce: ecommerceDatabase,
  cineflix: cineflixDatabase,
  rpg: rpgDatabase,
};

export const defaultDatabaseId = 'ecommerce';

export function getDatabaseById(id: string): DatabaseSchema {
  return allDatabases[id] || ecommerceDatabase;
}
