export type ColumnType = 'INTEGER' | 'TEXT' | 'REAL' | 'BOOLEAN' | 'DATETIME';

export interface ColumnDef {
  name: string;
  type: ColumnType;
  isPk?: boolean;
  isFk?: boolean;
  fkTarget?: {
    table: string;
    column: string;
  };
  nullable?: boolean;
  description?: string;
}

export interface TableSchema {
  name: string;
  label?: string;
  description: string;
  columns: ColumnDef[];
  initialData: Record<string, any>[];
}

export interface DatabaseSchema {
  id: string;
  name: string;
  description: string;
  theme: string;
  tables: TableSchema[];
}

export interface QueryResult {
  columns: string[];
  rows: any[][];
  rowCount: number;
  executionTimeMs: number;
  error?: string;
  rawSql: string;
}

export interface SmartError {
  type: 'SYNTAX' | 'NO_SUCH_TABLE' | 'NO_SUCH_COLUMN' | 'AMBIGUOUS_COLUMN' | 'MISSING_FROM' | 'EMPTY_QUERY' | 'RUNTIME';
  title: string;
  explanation: string;
  suggestion: string;
  tip?: string;
  highlightClause?: string;
}
