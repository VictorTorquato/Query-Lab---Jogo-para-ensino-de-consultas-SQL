import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { DatabaseSchema, QueryResult } from '../types/sql';
import { allDatabases, defaultDatabaseId } from '../data/databases';

class SqliteEngine {
  private SQL: SqlJsStatic | null = null;
  private db: Database | null = null;
  private currentDbId: string = defaultDatabaseId;
  private isInitialized = false;

  public async init(): Promise<void> {
    if (this.isInitialized && this.db) return;

    try {
      this.SQL = await initSqlJs({
        locateFile: () => sqlWasmUrl,
      });
      await this.loadDatabase(this.currentDbId);
      this.isInitialized = true;
    } catch (err) {
      console.warn('Falha ao carregar o sql.js:', err);
      this.isInitialized = true;
    }
  }

  public async loadDatabase(databaseId: string): Promise<void> {
    const schema: DatabaseSchema = allDatabases[databaseId] || allDatabases[defaultDatabaseId];
    this.currentDbId = schema.id;

    if (!this.SQL) {
      try {
        this.SQL = await initSqlJs({ locateFile: () => sqlWasmUrl });
      } catch (e) {
        // sem o wasm o banco não é criado
      }
    }

    if (this.SQL) {
      if (this.db) {
        try { this.db.close(); } catch (e) {}
      }
      this.db = new this.SQL.Database();
      this.seedDatabase(schema);
    }
  }

  private seedDatabase(schema: DatabaseSchema): void {
    if (!this.db) return;

    for (const table of schema.tables) {
      const colDefs = table.columns.map((col) => {
        let def = `"${col.name}" ${col.type}`;
        if (col.isPk) def += ' PRIMARY KEY';
        return def;
      });

      const createTableSql = `CREATE TABLE "${table.name}" (${colDefs.join(', ')});`;
      this.db.run(createTableSql);

      if (table.initialData && table.initialData.length > 0) {
        for (const row of table.initialData) {
          const keys = Object.keys(row);
          const cols = keys.map((k) => `"${k}"`).join(', ');
          const placeholders = keys.map(() => '?').join(', ');
          const values = keys.map((k) => row[k]);
          const insertSql = `INSERT INTO "${table.name}" (${cols}) VALUES (${placeholders});`;
          this.db.run(insertSql, values);
        }
      }
    }
  }

  public executeQuery(sql: string): QueryResult {
    const trimmed = sql.trim().replace(/;+$/, '');
    if (!trimmed) {
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        executionTimeMs: 0,
        error: 'A consulta SQL está vazia.',
        rawSql: sql,
      };
    }

    const t0 = performance.now();

    if (this.db) {
      try {
        const results = this.db.exec(trimmed);
        const executionTimeMs = parseFloat(Math.max(0.2, performance.now() - t0).toFixed(2));

        if (results.length === 0) {
          return { columns: [], rows: [], rowCount: 0, executionTimeMs, rawSql: trimmed };
        }

        const firstResult = results[0];
        return {
          columns: firstResult.columns,
          rows: firstResult.values,
          rowCount: firstResult.values.length,
          executionTimeMs,
          rawSql: trimmed,
        };
      } catch (err: any) {
        const executionTimeMs = parseFloat(Math.max(0.2, performance.now() - t0).toFixed(2));
        return {
          columns: [],
          rows: [],
          rowCount: 0,
          executionTimeMs,
          error: err?.message || String(err),
          rawSql: trimmed,
        };
      }
    }

    return this.fallbackExecute(trimmed, t0);
  }

  private fallbackExecute(sql: string, t0: number): QueryResult {
    const schema = allDatabases[this.currentDbId] || allDatabases[defaultDatabaseId];
    try {
      const matchFrom = sql.match(/FROM\s+([a-zA-Z0-9_]+)/i);
      if (!matchFrom) {
        return { columns: [], rows: [], rowCount: 0, executionTimeMs: 0.2, error: 'Tabela de origem não encontrada.', rawSql: sql };
      }

      const tableName = matchFrom[1].toLowerCase();
      const table = schema.tables.find((t) => t.name.toLowerCase() === tableName);
      if (!table) {
        return { columns: [], rows: [], rowCount: 0, executionTimeMs: 0.2, error: `no such table: ${tableName}`, rawSql: sql };
      }

      let data = [...table.initialData];

      const matchSelect = sql.match(/SELECT\s+(.+?)\s+FROM/i);
      const selectPart = matchSelect ? matchSelect[1].trim() : '*';

      let columns: string[] = [];
      if (selectPart === '*') {
        columns = table.columns.map((c) => c.name);
      } else {
        columns = selectPart.split(',').map((c) => c.trim().replace(/^.*AS\s+/i, '').replace(/^[a-zA-Z0-9_]+\./, ''));
      }

      const rows = data.map((row) => {
        if (selectPart === '*') return table.columns.map((c) => row[c.name] ?? null);
        return selectPart.split(',').map((c) => {
          const rawCol = c.trim().replace(/\s+AS\s+.*$/i, '').replace(/^[a-zA-Z0-9_]+\./, '');
          return row[rawCol] ?? null;
        });
      });

      const executionTimeMs = parseFloat(Math.max(0.2, performance.now() - t0).toFixed(2));
      return { columns, rows, rowCount: rows.length, executionTimeMs, rawSql: sql };
    } catch (e: any) {
      return { columns: [], rows: [], rowCount: 0, executionTimeMs: 0.2, error: e?.message || 'Erro na consulta.', rawSql: sql };
    }
  }

  public getCurrentDatabaseId(): string {
    return this.currentDbId;
  }
}

export const sqliteEngine = new SqliteEngine();
