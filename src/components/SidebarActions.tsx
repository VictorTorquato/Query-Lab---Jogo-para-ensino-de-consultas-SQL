import React, { useState } from 'react';
import { 
  Compass, Table as TableIcon, Filter, GitMerge, Layers, 
  ArrowUpDown, ChevronDown, ChevronRight, HelpCircle, BookOpen, 
  Trophy, Database, GraduationCap
} from 'lucide-react';
import { Level, LevelResult } from '../types/game';
import { DatabaseSchema } from '../types/sql';
import { NodeType } from '../types/nodes';
import { campaignLevels } from '../data/levels';

interface SidebarActionsProps {
  level: Level;
  currentLevelId: number;
  onSelectLevel: (levelId: number) => void;
  progress: Record<number, LevelResult>;
  hintsRevealed: number;
  onRevealHint: () => void;
  onOpenConcept: () => void;
  onOpenBadges: () => void;
  onAddNode: (type: NodeType) => void;
  database: DatabaseSchema;
  gameMode: 'campaign' | 'sandbox';
  onToggleMode: () => void;
}

export const SidebarActions: React.FC<SidebarActionsProps> = ({
  level,
  currentLevelId,
  onSelectLevel,
  progress,
  hintsRevealed,
  onRevealHint,
  onOpenConcept,
  onOpenBadges,
  onAddNode,
  database,
  gameMode,
  onToggleMode,
}) => {
  const [schemaExpanded, setSchemaExpanded] = useState(true);
  const [activeTableSchema, setActiveTableSchema] = useState<string>(database.tables[0]?.name || 'produtos');

  const completedCount = Object.values(progress).filter((p) => p.completed).length;

  return (
    <aside className="w-full lg:w-80 bg-[#2C2C2C] border-r border-[#444444] flex flex-col h-full overflow-y-auto p-4 space-y-4 select-none shrink-0 text-[#EAEAEA]">
      
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-[#8B1E2F] text-white shadow-sm">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {gameMode === 'campaign' ? 'Missão' : 'Modo Sandbox'}
            </span>
          </div>

          <button
            onClick={onOpenBadges}
            className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded bg-[#8B1E2F] hover:bg-[#A32035] text-white border border-[#6E1422] transition-colors shadow-sm"
          >
            <Trophy className="w-3 h-3 text-amber-300" />
            <span>{completedCount}/{campaignLevels.length}</span>
          </button>
        </div>

        {gameMode === 'campaign' && (
          <div className="relative">
            <select
              value={currentLevelId}
              onChange={(e) => onSelectLevel(Number(e.target.value))}
              className="w-full bg-[#1E1E1E] text-white text-xs font-bold rounded-lg px-3 py-2.5 border border-[#444444] hover:border-[#8B1E2F] focus:outline-none focus:border-[#8B1E2F] transition-all cursor-pointer appearance-none pr-8"
            >
              {campaignLevels.map((lvl) => {
                const isDone = progress[lvl.id]?.completed;
                const stars = progress[lvl.id]?.stars || 0;
                return (
                  <option key={lvl.id} value={lvl.id} className="bg-[#242424] text-white">
                    Fase #{lvl.number}: {lvl.title} {isDone ? `★`.repeat(stars) : ''}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#888888] absolute right-3 top-3.5 pointer-events-none" />
          </div>
        )}
      </div>

      {gameMode === 'campaign' && (
        <div className="p-3.5 rounded-xl bg-[#343434] border border-[#8B1E2F]/80 space-y-2.5 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#FFA4AF] uppercase tracking-wider">Objetivo</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#8B1E2F] text-white font-semibold">
              {level.category}
            </span>
          </div>

          <p className="text-xs text-white font-medium leading-relaxed">
            {level.missionGoal}
          </p>

          <div className="pt-2 border-t border-[#484848] flex items-center justify-between">
            <button
              onClick={onRevealHint}
              disabled={hintsRevealed >= level.hints.length}
              className={`flex items-center gap-1 text-[11px] font-bold transition-colors ${
                hintsRevealed >= level.hints.length
                  ? 'text-[#777777] cursor-not-allowed'
                  : 'text-amber-400 hover:text-amber-300'
              }`}
            >
              <HelpCircle className="w-3 h-3" />
              <span>Pedir Dica ({hintsRevealed}/{level.hints.length})</span>
            </button>

            <button
              onClick={onOpenConcept}
              className="flex items-center gap-1 text-[11px] font-bold text-[#BBBBBB] hover:text-white transition-colors"
            >
              <BookOpen className="w-3 h-3" />
              <span>Teoria</span>
            </button>
          </div>

          {hintsRevealed > 0 && (
            <div className="p-2.5 rounded-lg bg-[#2A2A2A] border border-amber-600/50 text-[11px] text-amber-200 leading-relaxed space-y-1 animate-fadeIn">
              <span className="font-bold text-amber-400 block">💡 Dica #{hintsRevealed}:</span>
              <p>{level.hints[hintsRevealed - 1]}</p>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#AAAAAA] uppercase tracking-wider">
            Ações
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          <button
            onClick={() => onAddNode('select')}
            className="flex items-center justify-between p-2.5 rounded-xl bg-[#222222] hover:bg-[#8B1E2F]/40 border border-[#444444] hover:border-[#8B1E2F] text-left transition-all group active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-[#8B1E2F] text-white">
                <TableIcon className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Selecionar Dados</div>
                <div className="text-[10px] text-[#AAAAAA] font-mono">Tabela &amp; Colunas</div>
              </div>
            </div>
            <span className="text-[#FFA4AF] font-bold text-sm">+</span>
          </button>

          <button
            onClick={() => onAddNode('filter')}
            className="flex items-center justify-between p-2.5 rounded-xl bg-[#222222] hover:bg-amber-950/40 border border-[#444444] hover:border-[#D97706] text-left transition-all group active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-[#B45309] text-white">
                <Filter className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Filtrar Dados</div>
                <div className="text-[10px] text-[#AAAAAA] font-mono">Condições (WHERE)</div>
              </div>
            </div>
            <span className="text-amber-400 font-bold text-sm">+</span>
          </button>

          <button
            onClick={() => onAddNode('join')}
            className="flex items-center justify-between p-2.5 rounded-xl bg-[#222222] hover:bg-[#8B1E2F]/30 border border-[#444444] hover:border-[#8B1E2F] text-left transition-all group active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-[#8B1E2F] text-white">
                <GitMerge className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Juntar Tabelas</div>
                <div className="text-[10px] text-[#AAAAAA] font-mono">Cruzamentos (JOIN)</div>
              </div>
            </div>
            <span className="text-rose-400 font-bold text-sm">+</span>
          </button>

          <button
            onClick={() => onAddNode('groupby')}
            className="flex items-center justify-between p-2.5 rounded-xl bg-[#222222] hover:bg-[#383838] border border-[#444444] hover:border-[#666666] text-left transition-all group active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-[#555555] text-white">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Agrupar &amp; Funções</div>
                <div className="text-[10px] text-[#AAAAAA] font-mono">GROUP BY / HAVING</div>
              </div>
            </div>
            <span className="text-white font-bold text-sm">+</span>
          </button>

          <button
            onClick={() => onAddNode('sort')}
            className="flex items-center justify-between p-2.5 rounded-xl bg-[#222222] hover:bg-[#383838] border border-[#444444] hover:border-[#8B1E2F] text-left transition-all group active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-[#8B1E2F] text-white">
                <ArrowUpDown className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Ordenar / Limitar</div>
                <div className="text-[10px] text-[#AAAAAA] font-mono">ORDER BY &amp; LIMIT</div>
              </div>
            </div>
            <span className="text-[#FFA4AF] font-bold text-sm">+</span>
          </button>
        </div>
      </div>

      <div className="pt-2 border-t border-[#444444] space-y-2">
        <button
          onClick={() => setSchemaExpanded(!schemaExpanded)}
          className="w-full flex items-center justify-between text-[10px] font-bold text-[#AAAAAA] hover:text-white uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Database className="w-3 h-3 text-[#FFA4AF]" />
            <span>Esquema do Banco de Dados</span>
          </div>
          {schemaExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {schemaExpanded && (
          <div className="p-2.5 rounded-xl bg-[#1E1E1E] border border-[#444444] space-y-2 text-xs">
            <div className="flex flex-wrap gap-1">
              {database.tables.map((tbl) => (
                <button
                  key={tbl.name}
                  onClick={() => setActiveTableSchema(tbl.name)}
                  className={`px-2 py-1 rounded text-[10px] font-bold font-mono transition-colors ${
                    activeTableSchema === tbl.name
                      ? 'bg-[#8B1E2F] text-white shadow-sm'
                      : 'bg-[#2A2A2A] text-[#AAAAAA] hover:text-white'
                  }`}
                >
                  {tbl.name}
                </button>
              ))}
            </div>

            {(() => {
              const tbl = database.tables.find((t) => t.name === activeTableSchema) || database.tables[0];
              if (!tbl) return null;
              return (
                <div className="space-y-1 font-mono text-[11px] pt-1">
                  {tbl.columns.map((col) => (
                    <div key={col.name} className="flex items-center justify-between text-[#CCCCCC]">
                      <span className="flex items-center gap-1">
                        {col.isPk ? '🔑' : col.isFk ? '🔗' : '📄'}
                        <strong className="text-white">{col.name}</strong>
                      </span>
                      <span className="text-[10px] text-[#888888]">{col.type}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </aside>
  );
};
