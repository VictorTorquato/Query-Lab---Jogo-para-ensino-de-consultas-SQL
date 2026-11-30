export type NodeType = 'select' | 'filter' | 'join' | 'groupby' | 'sort';

export interface BaseNodeData {
  id: string;
  type: NodeType;
  title: string;
  x: number;
  y: number;
}

export interface SelectColumnItem {
  name: string;
  alias?: string;
  aggregate?: 'NONE' | 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX';
}

export interface SelectNodeData extends BaseNodeData {
  type: 'select';
  table: string;
  isWildcard: boolean;
  columns: SelectColumnItem[];
}

export interface FilterCondition {
  id: string;
  column: string;
  operator: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'LIKE' | 'IN';
  value: string;
  logicalOp?: 'AND' | 'OR';
}

export interface FilterNodeData extends BaseNodeData {
  type: 'filter';
  conditions: FilterCondition[];
}

export interface JoinNodeData extends BaseNodeData {
  type: 'join';
  joinType: 'INNER JOIN' | 'LEFT JOIN';
  rightTable: string;
  leftCol: string;
  rightCol: string;
}

export interface GroupByNodeData extends BaseNodeData {
  type: 'groupby';
  columns: string[];
  havingCondition?: {
    aggregate: 'COUNT' | 'SUM' | 'AVG' | 'MAX' | 'MIN';
    column: string;
    operator: '=' | '!=' | '>' | '<' | '>=' | '<=';
    value: string;
  };
}

export interface SortNodeData extends BaseNodeData {
  type: 'sort';
  column: string;
  direction: 'ASC' | 'DESC';
  limitEnabled: boolean;
  limitCount: number;
}

export type QueryNode = SelectNodeData | FilterNodeData | JoinNodeData | GroupByNodeData | SortNodeData;

export interface NodeConnection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}
