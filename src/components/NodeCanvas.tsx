import React, { useState, useEffect, useMemo } from 'react';
import { 
  Table as TableIcon, Filter, GitMerge, Layers, ArrowUpDown, 
  Trash2, Play, Sparkles, RotateCcw, Copy, Check, CheckCircle2,
  Unlink, Link2, X, AlertCircle
} from 'lucide-react';
import { QueryNode, NodeConnection, SelectNodeData, FilterNodeData, JoinNodeData, GroupByNodeData, SortNodeData } from '../types/nodes';
import { DatabaseSchema } from '../types/sql';
import { getConnectedNodeIds } from '../engine/nodeCompiler';

interface ConnectionValidation {
  isValid: boolean;
  reason?: string;
}

// verifica se a conexão entre dois nós é válida
export function validateNodeConnection(
  fromNode: QueryNode,
  toNode: QueryNode,
  connections: NodeConnection[]
): ConnectionValidation {
  // nó não pode ligar nele mesmo
  if (fromNode.id === toNode.id) {
    return { isValid: false, reason: 'Não é possível conectar um card a si mesmo.' };
  }

  // evita conexão repetida, nos dois sentidos
  const exists = connections.some(
    (c) =>
      (c.fromNodeId === fromNode.id && c.toNodeId === toNode.id) ||
      (c.fromNodeId === toNode.id && c.toNodeId === fromNode.id)
  );
  if (exists) {
    return { isValid: false, reason: 'Estes dois cards já estão conectados.' };
  }

  // Selecionar não liga com outro Selecionar
  if (fromNode.type === 'select' && toNode.type === 'select') {
    return {
      isValid: false,
      reason: 'Conexão inválida: "Selecionar Dados" não pode se conectar a outro "Selecionar Dados". Em SQL, uma consulta padrão possui apenas uma tabela base no FROM (use "Juntar Tabelas" para cruzar múltiplas tabelas).',
    };
  }

  // nada entra no Selecionar, ele é o início da consulta
  if (toNode.type === 'select') {
    return {
      isValid: false,
      reason: 'Conexão inválida: "Selecionar Dados" é o ponto de partida da consulta e não pode receber conexões de outros cards.',
    };
  }

  // Ordenar é sempre o último passo
  if (fromNode.type === 'sort' && toNode.type !== 'sort') {
    return {
      isValid: false,
      reason: 'Conexão inválida: "Ordenar / Limitar" (ORDER BY/LIMIT) é a etapa final da consulta; nenhum nó de filtro ou junção pode vir depois dela.',
    };
  }

  // não encadear dois Ordenar
  if (fromNode.type === 'sort' && toNode.type === 'sort') {
    return {
      isValid: false,
      reason: 'Conexão inválida: Não é permitido encadear múltiplos nós de "Ordenar / Limitar". Configure a ordenação em um único nó.',
    };
  }

  // não encadear dois Agrupar
  if (fromNode.type === 'groupby' && toNode.type === 'groupby') {
    return {
      isValid: false,
      reason: 'Conexão inválida: Uma consulta SQL possui apenas uma cláusula GROUP BY.',
    };
  }

  return { isValid: true };
}

interface NodeCanvasProps {
  nodes: QueryNode[];
  connections: NodeConnection[];
  onUpdateNodes: (nodes: QueryNode[]) => void;
  onUpdateConnections: (connections: NodeConnection[]) => void;
  database: DatabaseSchema;
  generatedSql: string;
  onExecute: () => void;
  onValidate: () => void;
  isExecuting: boolean;
  onResetNodes: () => void;
  gameMode: 'campaign' | 'sandbox';
}

export const NodeCanvas: React.FC<NodeCanvasProps> = ({
  nodes,
  connections,
  onUpdateNodes,
  onUpdateConnections,
  database,
  generatedSql,
  onExecute,
  onValidate,
  isExecuting,
  onResetNodes,
  gameMode,
}) => {
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [copied, setCopied] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // esconde o erro depois de 5s
  useEffect(() => {
    if (connectionError) {
      const timer = setTimeout(() => setConnectionError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [connectionError]);

  const handleMouseDown = (e: React.MouseEvent, nodeId: string) => {
    // só arrasta pelo cabeçalho ou fundo, não pelos campos e botões
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'BUTTON' || target.closest('button')) return;

    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    setDraggingNodeId(nodeId);
    setDragOffset({
      x: e.clientX - node.x,
      y: e.clientY - node.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingNodeId) return;

    const updated = nodes.map((node) => {
      if (node.id === draggingNodeId) {
        return {
          ...node,
          x: Math.max(10, e.clientX - dragOffset.x),
          y: Math.max(10, e.clientY - dragOffset.y),
        };
      }
      return node;
    });

    onUpdateNodes(updated);
  };

  const handleMouseUp = () => {
    setDraggingNodeId(null);
  };

  const handleDeleteNode = (nodeId: string) => {
    onUpdateNodes(nodes.filter((n) => n.id !== nodeId));
    onUpdateConnections(connections.filter((c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId));
    if (connectSourceId === nodeId) setConnectSourceId(null);
  };

  const handleRemoveConnection = (connectionId: string) => {
    onUpdateConnections(connections.filter((c) => c.id !== connectionId));
    setConnectionError(null);
  };

  const handleDisconnectNode = (nodeId: string) => {
    onUpdateConnections(connections.filter((c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId));
    setConnectionError(null);
  };

  const handleDisconnectAll = () => {
    onUpdateConnections([]);
    setConnectSourceId(null);
    setConnectionError(null);
  };

  const handlePortClick = (nodeId: string, portType: 'output' | 'input') => {
    setConnectionError(null);

    if (!connectSourceId) {
      setConnectSourceId(nodeId);
    } else {
      if (connectSourceId === nodeId) {
        setConnectSourceId(null);
        return;
      }

      const sourceNode = nodes.find((n) => n.id === connectSourceId);
      const targetNode = nodes.find((n) => n.id === nodeId);

      if (!sourceNode || !targetNode) {
        setConnectSourceId(null);
        return;
      }

      // a porta clicada define a direção da conexão
      const fromNode = portType === 'input' ? sourceNode : targetNode;
      const toNode = portType === 'input' ? targetNode : sourceNode;

      const validation = validateNodeConnection(fromNode, toNode, connections);

      if (!validation.isValid) {
        setConnectionError(validation.reason || 'Conexão inválida entre estes cards.');
        setConnectSourceId(null);
        return;
      }

      onUpdateConnections([
        ...connections,
        {
          id: `conn-${Date.now()}`,
          fromNodeId: fromNode.id,
          toNodeId: toNode.id,
        },
      ]);
      setConnectSourceId(null);
    }
  };

  const updateNodeData = (nodeId: string, partial: any) => {
    onUpdateNodes(
      nodes.map((n) => {
        if (n.id === nodeId) {
          return { ...n, ...partial };
        }
        return n;
      })
    );
  };

  const handleCopySql = () => {
    if (!generatedSql) return;
    navigator.clipboard.writeText(generatedSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAutoOrganize = () => {
    const organized = nodes.map((n, idx) => ({
      ...n,
      x: 40 + idx * 340,
      y: 70,
    }));
    onUpdateNodes(organized);
  };

  const mainSelectNode = nodes.find((n) => n.type === 'select') as SelectNodeData | undefined;
  const mainTableName = mainSelectNode?.table || '';

  const connectedNodeIds = useMemo(() => {
    return getConnectedNodeIds(nodes, connections);
  }, [nodes, connections]);

  const invalidTargetIds = useMemo(() => {
    if (!connectSourceId) return new Set<string>();
    const source = nodes.find((n) => n.id === connectSourceId);
    if (!source) return new Set<string>();

    const invalidSet = new Set<string>();
    for (const n of nodes) {
      if (n.id === connectSourceId) continue;
      if (!validateNodeConnection(source, n, connections).isValid) {
        invalidSet.add(n.id);
      }
    }
    return invalidSet;
  }, [connectSourceId, nodes, connections]);

  return (
    <main
      className="flex-1 flex flex-col bg-[#242424] relative overflow-hidden select-none"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      <div className="px-4 py-2.5 bg-[#2C2C2C] border-b border-[#444444] flex items-center justify-between z-20 shrink-0">

        <div className="flex items-center gap-2">
          <button
            onClick={handleAutoOrganize}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#343434] hover:bg-[#8B1E2F]/40 hover:border-[#8B1E2F] text-[#EAEAEA] hover:text-white text-xs font-bold border border-[#444444] transition-all active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Auto-Organizar</span>
          </button>

          {connections.length > 0 && (
            <button
              onClick={handleDisconnectAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#343434] hover:bg-rose-950/60 hover:border-rose-700 text-[#CCCCCC] hover:text-rose-200 text-xs font-bold border border-[#444444] transition-all active:scale-95 cursor-pointer"
              title="Remover todas as conexões entre os cards"
            >
              <Unlink className="w-3.5 h-3.5 text-rose-400" />
              <span>Desconectar Todos</span>
            </button>
          )}

          <button
            onClick={onResetNodes}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#343434] hover:bg-[#3E3E3E] text-[#AAAAAA] hover:text-white text-xs border border-[#444444] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpar Canvas</span>
          </button>
        </div>

        {connectSourceId && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs animate-pulse">
            <Link2 className="w-3.5 h-3.5" />
            <span>Clique no nó de destino para conectar (ou clique no nó de origem para cancelar)</span>
            <button
              onClick={() => setConnectSourceId(null)}
              className="ml-1 p-0.5 hover:bg-amber-500/40 rounded text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {connectionError && (
        <div className="mx-4 mt-2.5 p-3 rounded-2xl bg-[#5C101D] border border-rose-500 text-rose-100 text-xs flex items-center justify-between shadow-xl animate-fadeIn z-30 shrink-0">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="font-medium leading-relaxed">{connectionError}</span>
          </div>
          <button
            onClick={() => setConnectionError(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-rose-200 hover:text-white transition-colors ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 relative overflow-auto p-6 bg-[radial-gradient(#383838_1px,transparent_1px)] [background-size:24px_24px]">
        
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 min-w-[1400px] min-h-[900px]">
          {connections.map((conn) => {
            const fromNode = nodes.find((n) => n.id === conn.fromNodeId);
            const toNode = nodes.find((n) => n.id === conn.toNodeId);
            if (!fromNode || !toNode) return null;

            const x1 = fromNode.x + 320;
            const y1 = fromNode.y + 60;
            const x2 = toNode.x;
            const y2 = toNode.y + 60;
            const dx = Math.abs(x2 - x1) * 0.5;
            const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={conn.id} className="pointer-events-auto group">
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="24"
                  className="cursor-pointer"
                  onClick={() => handleRemoveConnection(conn.id)}
                >
                  <title>Clique para desconectar estes cards</title>
                </path>

                <path d={d} fill="none" stroke="#1A1A1A" strokeWidth="8" opacity="0.8" />

                <path
                  d={d}
                  fill="none"
                  stroke="#8B1E2F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="group-hover:stroke-rose-500 group-hover:stroke-[4.5px] transition-all cursor-pointer"
                  onClick={() => handleRemoveConnection(conn.id)}
                />

                <g
                  transform={`translate(${midX}, ${midY})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveConnection(conn.id);
                  }}
                >
                  <circle
                    r="12"
                    fill="#242424"
                    stroke="#8B1E2F"
                    strokeWidth="2"
                    className="hover:fill-rose-700 hover:stroke-rose-300 transition-colors shadow-lg cursor-pointer"
                  />
                  <text
                    textAnchor="middle"
                    dy="3.5"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="bold"
                    className="select-none pointer-events-none"
                  >
                    ✕
                  </text>
                  <title>Remover esta conexão</title>
                </g>
              </g>
            );
          })}
        </svg>

        {nodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-6">
            <div className="max-w-md p-6 rounded-3xl bg-[#2C2C2C]/90 border border-dashed border-[#555555] space-y-2">
              <span className="text-3xl">🧩</span>
              <h3 className="text-sm font-bold text-white">Canvas Vazio</h3>
              <p className="text-xs text-[#AAAAAA]">
                Clique nos botões de <strong>Ações</strong> no menu à esquerda (como <em>Selecionar Dados</em>) para adicionar nós e começar a montar sua consulta.
              </p>
            </div>
          </div>
        )}

        {nodes.map((node) => {
          const isNodeConnected = connectedNodeIds.has(node.id);
          const hasAnyConnections = connections.some((c) => c.fromNodeId === node.id || c.toNodeId === node.id);
          const isConnectingFromMe = connectSourceId === node.id;

          const isInvalidTarget = invalidTargetIds.has(node.id);

          return (
            <div
              key={node.id}
              onMouseDown={(e) => handleMouseDown(e, node.id)}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
              className={`absolute w-80 rounded-2xl bg-[#2C2C2C] border shadow-2xl z-10 select-none cursor-grab active:cursor-grabbing transition-all ${
                isConnectingFromMe
                  ? 'border-amber-400 ring-2 ring-amber-400/40'
                  : isInvalidTarget
                  ? 'border-rose-900/60 opacity-60'
                  : 'border-[#444444] hover:border-[#666666]'
              }`}
            >
              {node.type !== 'select' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePortClick(node.id, 'input');
                  }}
                  title={connectSourceId ? (isInvalidTarget ? 'Conexão não permitida' : 'Conectar aqui') : 'Iniciar conexão a partir deste nó'}
                  className={`absolute -left-3 top-12 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-md z-30 ${
                    isConnectingFromMe
                      ? 'bg-amber-500 border-white scale-110'
                      : isInvalidTarget
                      ? 'bg-[#1E1E1E] border-rose-700 cursor-not-allowed opacity-50'
                      : 'bg-[#242424] border-[#8B1E2F] hover:bg-[#8B1E2F] hover:border-white'
                  }`}
                >
                  <div className="w-2 h-2 rounded-full bg-white" />
                </button>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePortClick(node.id, 'output');
                }}
                title={connectSourceId ? (isInvalidTarget ? 'Conexão não permitida' : 'Conectar aqui') : 'Iniciar conexão a partir deste nó'}
                className={`absolute -right-3 top-12 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-md z-30 ${
                  isConnectingFromMe
                    ? 'bg-amber-500 border-white scale-110'
                    : isInvalidTarget
                    ? 'bg-[#1E1E1E] border-rose-700 cursor-not-allowed opacity-50'
                    : 'bg-[#242424] border-[#8B1E2F] hover:bg-[#8B1E2F] hover:border-white'
                }`}
              >
                <div className="w-2 h-2 rounded-full bg-white" />
              </button>

              <div
                className={`p-2.5 rounded-t-2xl border-b flex items-center justify-between text-xs font-bold ${
                  node.type === 'select'
                    ? 'bg-[#8B1E2F] border-[#6E1422] text-white'
                    : node.type === 'filter'
                    ? 'bg-[#B45309] border-[#D97706] text-white'
                    : node.type === 'join'
                    ? 'bg-[#8B1E2F] border-[#A32035] text-white'
                    : node.type === 'groupby'
                    ? 'bg-[#555555] border-[#666666] text-white'
                    : 'bg-[#555555] border-[#444444] text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {node.type === 'select' && <TableIcon className="w-3.5 h-3.5" />}
                  {node.type === 'filter' && <Filter className="w-3.5 h-3.5" />}
                  {node.type === 'join' && <GitMerge className="w-3.5 h-3.5" />}
                  {node.type === 'groupby' && <Layers className="w-3.5 h-3.5" />}
                  {node.type === 'sort' && <ArrowUpDown className="w-3.5 h-3.5" />}
                  <span>{node.title}</span>
                </div>

                <div className="flex items-center gap-1">
                  {hasAnyConnections && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDisconnectNode(node.id);
                      }}
                      className="text-[#E0E0E0] hover:text-rose-200 transition-colors p-1 rounded hover:bg-black/20 cursor-pointer"
                      title="Desconectar este card do fluxo"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteNode(node.id)}
                    className="text-[#E0E0E0] hover:text-rose-300 transition-colors p-1 rounded hover:bg-black/20 cursor-pointer"
                    title="Remover este nó"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 space-y-3 text-xs">
                
                {/* Selecionar Dados */}
                {node.type === 'select' && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-[#AAAAAA] uppercase block mb-1">
                        1. Escolha a Tabela:
                      </label>
                      <select
                        value={node.table || ''}
                        onChange={(e) => updateNodeData(node.id, { table: e.target.value, isWildcard: false, columns: [] } as Partial<SelectNodeData>)}
                        className="w-full px-2.5 py-1.5 bg-[#1E1E1E] text-white font-bold font-mono rounded-lg border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                      >
                        <option value="">-- Selecione uma tabela --</option>
                        {database.tables.map((t) => (
                          <option key={t.name} value={t.name}>
                            {t.name} ({t.label || t.description})
                          </option>
                        ))}
                      </select>
                    </div>

                    {!node.table ? (
                      <div className="text-[11px] text-[#888888] italic py-2.5 px-2 text-center border border-dashed border-[#444444] rounded-lg">
                        Selecione uma tabela acima para visualizar as colunas.
                      </div>
                    ) : (
                      <div className="pt-1 border-t border-[#444444]">
                        <label className="text-[10px] font-bold text-[#AAAAAA] uppercase block mb-1.5">
                          2. Colunas para Projetar:
                        </label>

                        <label className="flex items-center gap-2 text-[11px] text-[#EAEAEA] cursor-pointer mb-2">
                          <input
                            type="checkbox"
                            checked={node.isWildcard}
                            onChange={(e) =>
                              updateNodeData(node.id, {
                                isWildcard: e.target.checked,
                                columns: [],
                              } as Partial<SelectNodeData>)
                            }
                            className="rounded bg-[#1E1E1E] text-[#8B1E2F] focus:ring-0"
                          />
                          <span className="font-semibold">Todas as Colunas (*)</span>
                        </label>

                        {!node.isWildcard && (
                          <div className="space-y-1.5">
                            <div className="text-[10px] text-[#888888]">Clique para selecionar colunas específicas:</div>
                            <div className="flex flex-wrap gap-1.5">
                              {(() => {
                                const tbl = database.tables.find((t) => t.name === node.table);
                                const availableCols = tbl?.columns.map((c) => c.name) || [];
                                return availableCols.map((col) => {
                                  const isSelected = (node.columns || []).some((c) => c.name === col);
                                  return (
                                    <button
                                      key={col}
                                      onClick={() => {
                                        const nextCols = isSelected
                                          ? node.columns.filter((c) => c.name !== col)
                                          : [...(node.columns || []), { name: col }];
                                        updateNodeData(node.id, { columns: nextCols } as Partial<SelectNodeData>);
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all ${
                                        isSelected
                                          ? 'bg-[#8B1E2F] text-white font-bold border border-[#6E1422] shadow-sm shadow-[#8B1E2F]/40'
                                          : 'bg-[#1E1E1E] text-[#AAAAAA] border border-[#444444] hover:text-white hover:border-[#666666]'
                                      }`}
                                    >
                                      {node.table}.{col}
                                    </button>
                                  );
                                });
                              })()}
                            </div>
                            {(node.columns || []).length === 0 && (
                              <div className="text-[10px] text-amber-300 italic pt-1">
                                Nenhuma coluna selecionada ainda.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Filtrar Dados */}
                {node.type === 'filter' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#AAAAAA] uppercase">Condições de Busca:</span>
                      <button
                        onClick={() => {
                          const newCond = {
                            id: `f-${Date.now()}`,
                            column: '',
                            operator: '=' as const,
                            value: '',
                            logicalOp: 'AND' as const,
                          };
                          updateNodeData(node.id, { conditions: [...(node.conditions || []), newCond] } as Partial<FilterNodeData>);
                        }}
                        className="text-[10px] text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                      >
                        + Nova Regra
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {(!node.conditions || node.conditions.length === 0) ? (
                        <div className="text-[11px] text-[#888888] italic py-2 text-center border border-dashed border-[#444444] rounded-lg">
                          Nenhuma condição criada.
                        </div>
                      ) : (
                        node.conditions.map((cond, idx) => (
                          <div key={cond.id} className="space-y-1.5 p-2 rounded-lg bg-[#1E1E1E] border border-[#444444]">
                            {idx > 0 && (
                              <div className="text-[10px] font-bold text-amber-400 uppercase">{cond.logicalOp || 'AND'}</div>
                            )}
                            <input
                              type="text"
                              value={cond.column || ''}
                              onChange={(e) => {
                                const updatedConds = node.conditions.map((c) => (c.id === cond.id ? { ...c, column: e.target.value } : c));
                                updateNodeData(node.id, { conditions: updatedConds } as Partial<FilterNodeData>);
                              }}
                              placeholder="Coluna (ex: preco ou categoria)"
                              className="w-full px-2 py-1 bg-[#2C2C2C] text-[#EAEAEA] text-xs font-mono rounded border border-[#444444] focus:outline-none focus:border-[#B45309]"
                            />

                            <div className="flex items-center gap-1">
                              <select
                                value={cond.operator}
                                onChange={(e) => {
                                  const updatedConds = node.conditions.map((c) =>
                                    c.id === cond.id ? { ...c, operator: e.target.value as any } : c
                                  );
                                  updateNodeData(node.id, { conditions: updatedConds } as Partial<FilterNodeData>);
                                }}
                                className="px-2 py-1 bg-[#2C2C2C] text-amber-300 font-bold text-xs rounded border border-[#444444]"
                              >
                                <option value="=">=</option>
                                <option value=">=">&gt;=</option>
                                <option value="<=">&lt;=</option>
                                <option value="!=">!=</option>
                                <option value=">">&gt;</option>
                                <option value="<">&lt;</option>
                                <option value="LIKE">LIKE</option>
                              </select>

                              <input
                                type="text"
                                value={cond.value ?? ''}
                                onChange={(e) => {
                                  const updatedConds = node.conditions.map((c) => (c.id === cond.id ? { ...c, value: e.target.value } : c));
                                  updateNodeData(node.id, { conditions: updatedConds } as Partial<FilterNodeData>);
                                }}
                                placeholder="Valor desejado"
                                className="flex-1 px-2 py-1 bg-[#2C2C2C] text-[#EAEAEA] text-xs font-mono rounded border border-[#444444] focus:outline-none focus:border-[#B45309]"
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Juntar Tabelas */}
                {node.type === 'join' && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-[#AAAAAA] uppercase block mb-1">
                        1. Juntar com a Tabela:
                      </label>
                      <select
                        value={node.rightTable || ''}
                        onChange={(e) => updateNodeData(node.id, { rightTable: e.target.value } as Partial<JoinNodeData>)}
                        className="w-full px-2.5 py-1.5 bg-[#1E1E1E] text-white font-bold font-mono rounded-lg border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                      >
                        <option value="">-- Selecione a tabela secundária --</option>
                        {database.tables.map((t) => (
                          <option key={t.name} value={t.name}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] font-bold text-[#AAAAAA] uppercase block mb-1">
                          Coluna Origem:
                        </label>
                        <input
                          type="text"
                          value={node.leftCol || ''}
                          onChange={(e) => updateNodeData(node.id, { leftCol: e.target.value } as Partial<JoinNodeData>)}
                          placeholder="Ex: id"
                          className="w-full px-2 py-1 bg-[#1E1E1E] text-[#EAEAEA] text-xs font-mono rounded border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[#AAAAAA] uppercase block mb-1">
                          Coluna Destino:
                        </label>
                        <input
                          type="text"
                          value={node.rightCol || ''}
                          onChange={(e) => updateNodeData(node.id, { rightCol: e.target.value } as Partial<JoinNodeData>)}
                          placeholder="Ex: cliente_id"
                          className="w-full px-2 py-1 bg-[#1E1E1E] text-[#EAEAEA] text-xs font-mono rounded border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                        />
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-[#FFA4AF] pt-1">
                      Ligação: {mainTableName || 'origem'}.{node.leftCol || '?'} = {node.rightTable || 'destino'}.{node.rightCol || '?'}
                    </div>
                  </div>
                )}

                {/* Ordenar / Limitar */}
                {node.type === 'sort' && (
                  <div className="space-y-2.5">
                    <div className="text-[10px] font-bold text-[#AAAAAA] uppercase">1. Coluna de Ordenação:</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={node.column || ''}
                        onChange={(e) => updateNodeData(node.id, { column: e.target.value } as Partial<SortNodeData>)}
                        placeholder="Coluna (ex: preco)"
                        className="flex-1 px-2 py-1 bg-[#1E1E1E] text-amber-300 font-mono text-xs rounded border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                      />
                      <select
                        value={node.direction || 'ASC'}
                        onChange={(e) => updateNodeData(node.id, { direction: e.target.value as any } as Partial<SortNodeData>)}
                        className="px-2 py-1 bg-[#1E1E1E] text-amber-300 font-bold text-xs rounded border border-[#444444]"
                      >
                        <option value="ASC">ASC</option>
                        <option value="DESC">DESC</option>
                      </select>
                    </div>

                    <div className="pt-1 border-t border-[#444444] flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-[11px] text-[#CCCCCC] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={node.limitEnabled || false}
                          onChange={(e) => updateNodeData(node.id, { limitEnabled: e.target.checked } as Partial<SortNodeData>)}
                          className="rounded bg-[#1E1E1E] text-[#8B1E2F] focus:ring-0"
                        />
                        <span>Limitar Linhas (LIMIT)</span>
                      </label>
                      {node.limitEnabled && (
                        <input
                          type="number"
                          min="1"
                          value={node.limitCount || ''}
                          onChange={(e) => updateNodeData(node.id, { limitCount: parseInt(e.target.value) || 0 } as Partial<SortNodeData>)}
                          placeholder="Qtd"
                          className="w-16 px-2 py-0.5 bg-[#1E1E1E] text-white font-mono text-xs rounded border border-[#444444] text-center"
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Agrupar */}
                {node.type === 'groupby' && (
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-[#AAAAAA] uppercase">Agrupar por Coluna:</div>
                    <input
                      type="text"
                      value={node.columns?.[0] || ''}
                      onChange={(e) => updateNodeData(node.id, { columns: e.target.value ? [e.target.value] : [] } as Partial<GroupByNodeData>)}
                      placeholder="Coluna (ex: categoria)"
                      className="w-full px-2 py-1 bg-[#1E1E1E] text-white font-mono text-xs rounded border border-[#444444] focus:outline-none focus:border-[#8B1E2F]"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-[#2C2C2C] border-t border-[#444444] p-3.5 space-y-2.5 z-20 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-white uppercase tracking-wider">Código SQL Gerado da Montagem</span>
          <button
            onClick={handleCopySql}
            disabled={!generatedSql}
            className={`flex items-center gap-1 text-[11px] transition-colors ${
              generatedSql ? 'text-[#AAAAAA] hover:text-white cursor-pointer' : 'text-[#666666] cursor-not-allowed'
            }`}
          >
            {copied ? <Check className="w-3 h-3 text-[#FFA4AF]" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copiado!' : 'Copiar'}</span>
          </button>
        </div>

        <div className="p-2.5 rounded-xl bg-[#1E1E1E] border border-[#444444] font-mono text-xs text-amber-300 overflow-x-auto min-h-[38px] flex items-center shadow-inner">
          {generatedSql ? (
            <code>{generatedSql}</code>
          ) : (
            <span className="text-[#777777] italic text-[11px]">
              -- Preencha e conecte os nós acima para gerar a consulta SQL
            </span>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={onExecute}
            disabled={isExecuting || !generatedSql}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
              generatedSql
                ? 'bg-[#383838] hover:bg-[#444444] text-[#EAEAEA] hover:text-white border-[#555555] cursor-pointer'
                : 'bg-[#262626] text-[#666666] border-[#383838] cursor-not-allowed'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Executar Prévia</span>
          </button>

          {gameMode === 'campaign' && (
            <button
              onClick={onValidate}
              disabled={isExecuting || !generatedSql}
              className={`flex items-center gap-1.5 px-6 py-2 rounded-xl text-xs font-bold shadow-lg transition-all active:scale-95 ${
                generatedSql
                  ? 'bg-gradient-to-r from-[#8B1E2F] via-[#A32035] to-[#721523] hover:from-[#721523] hover:to-[#5C101D] text-white shadow-[#8B1E2F]/30 cursor-pointer'
                  : 'bg-[#382628] text-[#888888] shadow-none cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Validar Resposta</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
