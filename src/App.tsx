import React, { useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { GameState, Level, LevelResult } from './types/game';
import { QueryResult, SmartError, DatabaseSchema } from './types/sql';
import { QueryNode, NodeConnection, NodeType, SelectNodeData, FilterNodeData, JoinNodeData, GroupByNodeData, SortNodeData } from './types/nodes';
import { campaignLevels } from './data/levels';
import { allDatabases, getDatabaseById } from './data/databases';
import { sqliteEngine } from './engine/sqliteEngine';
import { compileNodeGraph, createDefaultNodesForLevel } from './engine/nodeCompiler';
import { explainError } from './engine/errorExplainer';
import { validateSolution, ValidationResult } from './engine/validator';

import { SidebarActions } from './components/SidebarActions';
import { NodeCanvas } from './components/NodeCanvas';
import { RightPanelResults } from './components/RightPanelResults';
import { BadgesModal } from './components/BadgesModal';
import { ConceptModal } from './components/ConceptModal';
import { HowToPlayModal } from './components/HowToPlayModal';

const STORAGE_KEY = 'sql_dnd_nodes_game_ufop_charcoal_v4';

export function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Erro ao recuperar progresso:', e);
      }
    }
    return {
      currentLevelId: 1,
      gameMode: 'campaign',
      activeDatabaseId: 'ecommerce',
      progress: {},
      earnedBadges: [],
      soundEffects: true,
      hintsOpen: false,
    };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
  }, [gameState]);

  const currentLevel: Level = useMemo(() => {
    return campaignLevels.find((l) => l.id === gameState.currentLevelId) || campaignLevels[0];
  }, [gameState.currentLevelId]);

  const activeDbSchema: DatabaseSchema = useMemo(() => {
    const dbId = gameState.gameMode === 'campaign' ? currentLevel.databaseId : gameState.activeDatabaseId;
    return getDatabaseById(dbId);
  }, [gameState.gameMode, currentLevel.databaseId, gameState.activeDatabaseId]);

  const [nodes, setNodes] = useState<QueryNode[]>(() => {
    return createDefaultNodesForLevel().nodes;
  });

  const [connections, setConnections] = useState<NodeConnection[]>(() => {
    return createDefaultNodesForLevel().connections;
  });

  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [levelStartTime, setLevelStartTime] = useState(Date.now());

  const [isEngineReady, setIsEngineReady] = useState(false);
  const [generatedSql, setGeneratedSql] = useState('');
  const [userResult, setUserResult] = useState<QueryResult | null>(null);
  const [expectedResult, setExpectedResult] = useState<QueryResult | null>(null);
  const [smartError, setSmartError] = useState<SmartError | null>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const [badgesModalOpen, setBadgesModalOpen] = useState(false);
  const [conceptModalOpen, setConceptModalOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);

  useEffect(() => {
    const initDb = async () => {
      try {
        await sqliteEngine.init();
        await sqliteEngine.loadDatabase(activeDbSchema.id);
        setIsEngineReady(true);
      } catch (err) {
        console.warn('Falha ao iniciar o banco:', err);
        setIsEngineReady(true);
      }
    };
    initDb();
  }, [activeDbSchema.id]);

  // limpa a área de montagem ao trocar de fase
  const resetLevelNodes = useCallback(() => {
    const initial = createDefaultNodesForLevel();

    setNodes(initial.nodes);
    setConnections(initial.connections);
    setHintsRevealed(0);
    setLevelStartTime(Date.now());
    setSmartError(null);
    setValidationResult(null);

    const comp = compileNodeGraph(initial.nodes, initial.connections);
    setGeneratedSql(comp.sql);
    if (comp.sql) {
      const res = sqliteEngine.executeQuery(comp.sql);
      setUserResult(res);
    } else {
      setUserResult(null);
    }
  }, []);

  useEffect(() => {
    resetLevelNodes();
  }, [gameState.currentLevelId, gameState.gameMode, activeDbSchema.id, resetLevelNodes]);

  // recompila e executa a cada mudança no grafo
  useEffect(() => {
    const comp = compileNodeGraph(nodes, connections);
    setGeneratedSql(comp.sql);

    if (comp.error && nodes.length > 0) {
      setSmartError({
        type: 'MISSING_FROM',
        title: 'Complete a Configuração dos Nós',
        explanation: comp.error,
        suggestion: 'Preencha os campos obrigatórios nos nós adicionados no canvas.',
        tip: 'Selecione uma tabela e as colunas desejadas no nó "Selecionar Dados".',
      });
      setUserResult(null);
    } else if (comp.sql) {
      setSmartError(null);
      const res = sqliteEngine.executeQuery(comp.sql);
      setUserResult(res);
      if (res.error) {
        const explained = explainError(res.error, comp.sql, activeDbSchema);
        setSmartError(explained);
      }
    } else {
      setUserResult(null);
      setSmartError(null);
    }
  }, [nodes, connections, activeDbSchema, isEngineReady]);

  const unlockBadge = (badgeId: string) => {
    if (!gameState.earnedBadges.includes(badgeId)) {
      setGameState((prev) => ({
        ...prev,
        earnedBadges: [...prev.earnedBadges, badgeId],
      }));
    }
  };

  const handleAddNode = (type: NodeType) => {
    const existingCount = nodes.length;
    const posX = 30 + (existingCount % 3) * 320;
    const posY = 40 + Math.floor(existingCount / 3) * 260;

    let newNode: QueryNode;

    switch (type) {
      case 'select':
        newNode = {
          id: `node-select-${Date.now()}`,
          type: 'select',
          title: 'Selecionar Dados',
          x: posX,
          y: posY,
          table: '',
          isWildcard: false,
          columns: [],
        } as SelectNodeData;
        break;
      case 'filter':
        newNode = {
          id: `node-filter-${Date.now()}`,
          type: 'filter',
          title: 'Filtrar Dados',
          x: posX,
          y: posY,
          conditions: [
            {
              id: `f-${Date.now()}`,
              column: '',
              operator: '=',
              value: '',
              logicalOp: 'AND',
            },
          ],
        } as FilterNodeData;
        break;
      case 'join':
        newNode = {
          id: `node-join-${Date.now()}`,
          type: 'join',
          title: 'Juntar Tabelas',
          x: posX,
          y: posY,
          joinType: 'INNER JOIN',
          rightTable: '',
          leftCol: '',
          rightCol: '',
        } as JoinNodeData;
        break;
      case 'groupby':
        newNode = {
          id: `node-groupby-${Date.now()}`,
          type: 'groupby',
          title: 'Agrupar & Funções',
          x: posX,
          y: posY,
          columns: [],
        } as GroupByNodeData;
        break;
      case 'sort':
        newNode = {
          id: `node-sort-${Date.now()}`,
          type: 'sort',
          title: 'Ordenar / Limitar',
          x: posX,
          y: posY,
          column: '',
          direction: 'ASC',
          limitEnabled: false,
          limitCount: 0,
        } as SortNodeData;
        break;
      default:
        return;
    }

    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
  };

  const handleExecuteQuery = () => {
    if (!generatedSql.trim()) return;
    setIsExecuting(true);
    setSmartError(null);

    const res = sqliteEngine.executeQuery(generatedSql);
    setUserResult(res);
    setIsExecuting(false);

    if (res.error) {
      const explained = explainError(res.error, generatedSql, activeDbSchema);
      setSmartError(explained);
    } else {
      if (res.executionTimeMs > 0 && res.executionTimeMs <= 5) {
        unlockBadge('speed_demon');
      }
    }
  };

  // valida a resposta no modo campanha
  const handleValidate = () => {
    if (!generatedSql.trim()) return;
    setIsExecuting(true);
    setSmartError(null);

    const userRes = sqliteEngine.executeQuery(generatedSql);
    setUserResult(userRes);

    if (userRes.error) {
      const explained = explainError(userRes.error, generatedSql, activeDbSchema);
      setSmartError(explained);
      setIsExecuting(false);
      return;
    }

    const expRes = sqliteEngine.executeQuery(currentLevel.expectedSql);
    setExpectedResult(expRes);

    const timeSpent = Math.floor((Date.now() - levelStartTime) / 1000);
    const val = validateSolution(userRes, expRes, currentLevel, hintsRevealed, timeSpent);
    setValidationResult(val);
    setIsExecuting(false);

    if (val.isCorrect) {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#8B1E2F', '#A32035', '#D97706', '#FFFFFF'],
      });

      const updatedProgress: Record<number, LevelResult> = {
        ...gameState.progress,
        [currentLevel.id]: {
          completed: true,
          stars: Math.max(gameState.progress[currentLevel.id]?.stars || 0, val.stars),
          bestTimeSeconds: Math.min(gameState.progress[currentLevel.id]?.bestTimeSeconds || 9999, timeSpent),
          hintsUsed: hintsRevealed,
          completedAt: new Date().toISOString(),
        },
      };

      setGameState((prev) => ({ ...prev, progress: updatedProgress }));

      if (updatedProgress[1]?.completed) unlockBadge('first_query');
      if (updatedProgress[3]?.completed) unlockBadge('filter_master');
      if (updatedProgress[7]?.completed) unlockBadge('join_expert');
    } else {
      setSmartError({
        type: 'RUNTIME',
        title: 'Resultado Divergente do Gabarito',
        explanation: val.message,
        suggestion: 'Compare os dados retornados com o gabarito na aba ao lado e ajuste as colunas ou filtros nos nós.',
        tip: currentLevel.hints[0] || 'Verifique se os campos exigidos na missão estão selecionados.',
      });
    }
  };

  const handleNextLevel = () => {
    if (currentLevel.number < campaignLevels.length) {
      setGameState((prev) => ({
        ...prev,
        currentLevelId: currentLevel.id + 1,
      }));
    }
  };

  return (
    <div className="h-screen w-screen bg-[#242424] text-[#F0F0F0] flex flex-col overflow-hidden font-sans select-none">

      <header className="bg-[#8B1E2F] border-b border-[#444444] px-6 py-3 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3.5">
          <div className="flex flex-col items-center justify-center bg-[#8B1E2F] text-white px-2 py-1 rounded shadow-sm border border-[#6E1422]">
            <span className="text-[10px] tracking-tighter font-serif opacity-90 leading-none">🏛️</span>
            <span className="text-xs font-black tracking-wider leading-tight">UFOP</span>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">
              Universidade Federal de Ouro Preto
            </h1>
            <p className="text-[11px] text-[#BBBBBB]">
              Plataforma Educacional para Ensino de Consultas SQL
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#222222] p-1 rounded-lg border border-[#444444] text-xs">
            <button
              onClick={() => setGameState(prev => ({ ...prev, gameMode: 'campaign' }))}
              className={`px-3 py-1 rounded font-bold transition-all ${
                gameState.gameMode === 'campaign'
                  ? 'bg-[#8B1E2F] text-white shadow-sm'
                  : 'text-[#AAAAAA] hover:text-white'
              }`}
            >
              Campanha
            </button>
            <button
              onClick={() => setGameState(prev => ({ ...prev, gameMode: 'sandbox' }))}
              className={`px-3 py-1 rounded font-bold transition-all ${
                gameState.gameMode === 'sandbox'
                  ? 'bg-[#8B1E2F] text-white shadow-sm'
                  : 'text-[#AAAAAA] hover:text-white'
              }`}
            >
              Sandbox Livre
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] border border-[#444444] text-amber-400 text-xs font-bold">
            <span>⭐ {Object.values(gameState.progress).reduce((acc, p) => acc + (p.stars || 0), 0)} Estrelas</span>
          </div>
          
          <button
            onClick={() => setHowToPlayOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#333333] border border-[#444444] hover:border-[#8B1E2F] text-white hover:text-amber-300 text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <span>🎮 Como Jogar</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        <SidebarActions
          level={currentLevel}
          currentLevelId={gameState.currentLevelId}
          onSelectLevel={(id) => setGameState((prev) => ({ ...prev, currentLevelId: id }))}
          progress={gameState.progress}
          hintsRevealed={hintsRevealed}
          onRevealHint={() => setHintsRevealed((prev) => Math.min(currentLevel.hints.length, prev + 1))}
          onOpenConcept={() => setConceptModalOpen(true)}
          onOpenBadges={() => setBadgesModalOpen(true)}
          onAddNode={handleAddNode}
          database={activeDbSchema}
          gameMode={gameState.gameMode}
          onToggleMode={() =>
            setGameState((prev) => ({
              ...prev,
              gameMode: prev.gameMode === 'campaign' ? 'sandbox' : 'campaign',
            }))
          }
        />

        <NodeCanvas
          nodes={nodes}
          connections={connections}
          onUpdateNodes={setNodes}
          onUpdateConnections={setConnections}
          database={activeDbSchema}
          generatedSql={generatedSql}
          onExecute={handleExecuteQuery}
          onValidate={handleValidate}
          isExecuting={isExecuting}
          onResetNodes={resetLevelNodes}
          gameMode={gameState.gameMode}
        />

        <RightPanelResults
          result={userResult}
          expectedResult={expectedResult}
          smartError={smartError}
          validationResult={validationResult}
          level={currentLevel}
          onNextLevel={handleNextLevel}
          gameMode={gameState.gameMode}
          isLastLevel={currentLevel.number === campaignLevels.length}
        />
      </div>

      <BadgesModal
        isOpen={badgesModalOpen}
        onClose={() => setBadgesModalOpen(false)}
        earnedBadges={gameState.earnedBadges}
      />

      <ConceptModal
        isOpen={conceptModalOpen}
        onClose={() => setConceptModalOpen(false)}
        level={currentLevel}
      />

      <HowToPlayModal
        isOpen={howToPlayOpen}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}

export default App;
