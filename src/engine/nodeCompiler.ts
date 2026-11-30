import { QueryNode, NodeConnection, SelectNodeData, FilterNodeData, JoinNodeData, GroupByNodeData, SortNodeData } from '../types/nodes';

export interface CompilationOutput {
  sql: string;
  error?: string;
}

// ids dos nós alcançáveis a partir do Selecionar Dados
export function getConnectedNodeIds(nodes: QueryNode[], connections: NodeConnection[], rootId?: string): Set<string> {
  const root = rootId ? nodes.find((n) => n.id === rootId) : nodes.find((n) => n.type === 'select');
  if (!root) return new Set();

  const visited = new Set<string>([root.id]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const conn of connections) {
      if (visited.has(conn.fromNodeId) && !visited.has(conn.toNodeId)) {
        visited.add(conn.toNodeId);
        changed = true;
      }
      if (visited.has(conn.toNodeId) && !visited.has(conn.fromNodeId)) {
        visited.add(conn.fromNodeId);
        changed = true;
      }
    }
  }

  return visited;
}

export function compileNodeGraph(nodes: QueryNode[], connections: NodeConnection[]): CompilationOutput {
  if (!nodes || nodes.length === 0) {
    return { sql: '', error: 'Adicione um nó "Selecionar Dados" para iniciar a montagem da consulta.' };
  }

  const selectNode = nodes.find((n) => n.type === 'select') as SelectNodeData | undefined;
  if (!selectNode) {
    return { sql: '', error: 'Falta o nó de Selecionar Dados com a tabela e as colunas.' };
  }

  // só entram na consulta os nós ligados ao Selecionar
  const connectedIds = getConnectedNodeIds(nodes, connections, selectNode.id);
  const activeNodes = nodes.filter((n) => connectedIds.has(n.id));

  if (!selectNode.table) {
    return { sql: '', error: 'Selecione uma tabela no nó "Selecionar Dados".' };
  }

  const tableName = selectNode.table;

  // SELECT
  let selectClause = 'SELECT ';
  if (selectNode.isWildcard) {
    selectClause += '*';
  } else if (selectNode.columns && selectNode.columns.length > 0) {
    const formattedCols = selectNode.columns.map((c) => {
      let colStr = `${tableName}.${c.name}`;
      if (c.aggregate && c.aggregate !== 'NONE') {
        colStr = `${c.aggregate}(${colStr})`;
      }
      if (c.alias) {
        colStr += ` AS ${c.alias}`;
      }
      return colStr;
    });
    selectClause += formattedCols.join(', ');
  } else {
    return { sql: '', error: 'No nó "Selecionar Dados", selecione ao menos uma coluna ou marque "Todas as Colunas (*)".' };
  }

  // FROM
  let fromClause = `FROM ${tableName}`;

  // JOIN
  const joinNodes = activeNodes.filter((n) => n.type === 'join') as JoinNodeData[];
  let joinClause = '';
  for (const j of joinNodes) {
    if (!j.rightTable || !j.leftCol?.trim() || !j.rightCol?.trim()) {
      return { sql: '', error: 'Preencha a tabela secundária e as colunas de ligação no nó "Juntar Tabelas".' };
    }
    joinClause += ` ${j.joinType} ${j.rightTable} ON ${tableName}.${j.leftCol.trim()} = ${j.rightTable}.${j.rightCol.trim()}`;
  }

  // WHERE
  const filterNodes = activeNodes.filter((n) => n.type === 'filter') as FilterNodeData[];
  let whereClause = '';
  if (filterNodes.length > 0) {
    const allConds: string[] = [];
    for (const fn of filterNodes) {
      if (fn.conditions && fn.conditions.length > 0) {
        for (let idx = 0; idx < fn.conditions.length; idx++) {
          const c = fn.conditions[idx];
          if (!c.column?.trim() || c.value === undefined || c.value === null || c.value === '') {
            return { sql: '', error: 'Preencha a coluna e o valor de comparação no nó "Filtrar Dados".' };
          }
          let val = c.value.trim();
          if (c.operator === 'LIKE') {
            if (!val.startsWith("'") && !val.endsWith("'")) {
              val = `'${val}'`;
            }
          } else if (isNaN(Number(val)) && !val.startsWith("'") && val !== 'NULL') {
            val = `'${val}'`;
          }
          const colWithTable = c.column.includes('.') ? c.column.trim() : `${tableName}.${c.column.trim()}`;
          const prefix = allConds.length > 0 ? ` ${c.logicalOp || 'AND'} ` : '';
          allConds.push(`${prefix}${colWithTable} ${c.operator} ${val}`);
        }
      }
    }
    if (allConds.length > 0) {
      whereClause = ' WHERE ' + allConds.join('');
    }
  }

  // GROUP BY / HAVING
  const groupByNodes = activeNodes.filter((n) => n.type === 'groupby') as GroupByNodeData[];
  let groupByClause = '';
  if (groupByNodes.length > 0) {
    const gNode = groupByNodes[0];
    if (gNode.columns && gNode.columns.length > 0) {
      const validCols = gNode.columns.filter((c) => c && c.trim()).map((c) => (c.includes('.') ? c.trim() : `${tableName}.${c.trim()}`));
      if (validCols.length > 0) {
        groupByClause = ` GROUP BY ${validCols.join(', ')}`;
      }
    }
    if (gNode.havingCondition && gNode.havingCondition.column?.trim()) {
      const hc = gNode.havingCondition;
      const col = hc.column.includes('.') ? hc.column.trim() : `${tableName}.${hc.column.trim()}`;
      groupByClause += ` HAVING ${hc.aggregate}(${col}) ${hc.operator} ${hc.value}`;
    }
  }

  // ORDER BY / LIMIT
  const sortNodes = activeNodes.filter((n) => n.type === 'sort') as SortNodeData[];
  let sortClause = '';
  if (sortNodes.length > 0) {
    const sNode = sortNodes[0];
    if (sNode.column && sNode.column.trim()) {
      const col = sNode.column.includes('.') ? sNode.column.trim() : `${tableName}.${sNode.column.trim()}`;
      sortClause = ` ORDER BY ${col} ${sNode.direction || 'ASC'}`;
      if (sNode.limitEnabled && sNode.limitCount > 0) {
        sortClause += ` LIMIT ${sNode.limitCount}`;
      }
    } else {
      return { sql: '', error: 'Informe a coluna para ordenar no nó "Ordenar / Limitar".' };
    }
  }

  const finalSql = `${selectClause} ${fromClause}${joinClause}${whereClause}${groupByClause}${sortClause}`.trim();
  return { sql: finalSql };
}

export function createDefaultNodesForLevel(): { nodes: QueryNode[]; connections: NodeConnection[] } {
  return {
    nodes: [],
    connections: [],
  };
}
