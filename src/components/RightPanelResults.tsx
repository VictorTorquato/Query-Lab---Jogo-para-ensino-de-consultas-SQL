import React, { useState } from 'react';
import { 
  Table as TableIcon, Zap, AlertTriangle, CheckCircle2, 
  HelpCircle, Lightbulb, ArrowRight, Database, Star, ChevronDown, ChevronUp 
} from 'lucide-react';
import { QueryResult, SmartError } from '../types/sql';
import { ValidationResult } from '../engine/validator';
import { Level } from '../types/game';

interface RightPanelResultsProps {
  result: QueryResult | null;
  expectedResult: QueryResult | null;
  smartError: SmartError | null;
  validationResult: ValidationResult | null;
  level: Level;
  onNextLevel: () => void;
  gameMode: 'campaign' | 'sandbox';
  isLastLevel: boolean;
}

export const RightPanelResults: React.FC<RightPanelResultsProps> = ({
  result,
  expectedResult,
  smartError,
  validationResult,
  level,
  onNextLevel,
  gameMode,
  isLastLevel,
}) => {
  const [activeTab, setActiveTab] = useState<'result' | 'expected'>('result');
  const [showTechnicalError, setShowTechnicalError] = useState(false);

  const isSuccess = validationResult?.isCorrect;
  const currentView = activeTab === 'expected' && expectedResult ? expectedResult : result;

  return (
    <aside className="w-full lg:w-96 bg-[#2C2C2C] border-l border-[#444444] flex flex-col h-full overflow-y-auto p-4 space-y-4 select-none shrink-0 text-[#EAEAEA]">
      
      <div className="flex items-center justify-between pb-3 border-b border-[#444444]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#8B1E2F] text-white shadow-sm">
            <TableIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              {smartError ? 'Diagnóstico & Erro' : 'Resultado da Consulta'}
            </h2>
            <p className="text-[10px] text-[#AAAAAA]">
              {currentView ? `${currentView.rowCount} registro(s)` : 'Aguardando execução'}
            </p>
          </div>
        </div>

        {currentView && !smartError && (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8B1E2F]/20 border border-[#8B1E2F]/50 text-[#FFA4AF] text-xs font-mono font-bold">
            <Zap className="w-3 h-3 fill-[#FFA4AF]" />
            <span>{currentView.executionTimeMs} ms</span>
          </div>
        )}
      </div>

      {isSuccess && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#8B1E2F] to-[#5C101D] border border-[#A32035] space-y-3 shadow-lg shadow-[#8B1E2F]/30 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-white" />
              <span className="text-sm font-bold text-white">Missão Concluída!</span>
            </div>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= (validationResult.stars || 3) ? 'text-amber-300 fill-amber-300' : 'text-[#444444]'
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="text-xs text-white font-medium leading-relaxed">
            {validationResult.message}
          </p>

          {!isLastLevel ? (
            <button
              onClick={onNextLevel}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#A32035] hover:bg-[#8B1E2F] text-white text-xs font-bold shadow-md transition-all hover:scale-[1.02] active:scale-95 border border-[#FFA4AF]/40"
            >
              <span>Avançar para Próxima Fase</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="text-xs font-bold text-amber-300 text-center py-1">
              🏆 Parabéns! Você concluiu os desafios da campanha!
            </div>
          )}
        </div>
      )}

      {smartError && (
        <div className="p-4 rounded-2xl bg-[#8B1E2F]/20 border border-[#8B1E2F]/70 space-y-3 shadow-xl animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 rounded-lg bg-[#8B1E2F] text-white shrink-0 shadow-sm">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#FFA4AF] bg-[#5C101D] px-2 py-0.5 rounded border border-[#8B1E2F]">
                Erro Identificado
              </span>
              <h3 className="text-xs font-bold text-white mt-1">{smartError.title}</h3>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#1E1E1E] border border-[#8B1E2F]/50 text-xs text-[#CCCCCC] space-y-1">
            <div className="font-bold text-[#FFA4AF] flex items-center gap-1 text-[11px]">
              <HelpCircle className="w-3 h-3" />
              <span>O que aconteceu?</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#CCCCCC] font-sans">
              {smartError.explanation}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#1E1E1E] border border-amber-600/40 text-xs text-[#CCCCCC] space-y-1">
            <div className="font-bold text-amber-400 flex items-center gap-1 text-[11px]">
              <Lightbulb className="w-3 h-3" />
              <span>Como resolver:</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#CCCCCC] font-sans">
              {smartError.suggestion}
            </p>
          </div>

          {smartError.tip && (
            <div className="p-2 rounded-lg bg-[#8B1E2F]/20 border border-[#8B1E2F]/50 text-[11px] text-amber-200">
              💡 <strong>Dica:</strong> {smartError.tip}
            </div>
          )}

          {result?.error && (
            <div>
              <button
                onClick={() => setShowTechnicalError(!showTechnicalError)}
                className="flex items-center gap-1 text-[10px] text-[#888888] hover:text-white transition-colors"
              >
                <span>{showTechnicalError ? 'Ocultar' : 'Ver'} detalhe técnico do SQLite</span>
                {showTechnicalError ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
              </button>
              {showTechnicalError && (
                <pre className="mt-1 p-2 rounded bg-[#1E1E1E] text-[10px] font-mono text-rose-300 border border-[#444444] overflow-x-auto">
                  {result.error}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {gameMode === 'campaign' && expectedResult && (
        <div className="flex items-center bg-[#1E1E1E] p-1 rounded-xl border border-[#444444] text-xs">
          <button
            onClick={() => setActiveTab('result')}
            className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all ${
              activeTab === 'result'
                ? 'bg-[#8B1E2F] text-white shadow-sm'
                : 'text-[#AAAAAA] hover:text-white'
            }`}
          >
            Seu Resultado
          </button>
          <button
            onClick={() => setActiveTab('expected')}
            className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all ${
              activeTab === 'expected'
                ? 'bg-[#8B1E2F] text-white shadow-sm'
                : 'text-[#AAAAAA] hover:text-white'
            }`}
          >
            Gabarito Esperado
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col min-h-[240px]">
        {!currentView ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-[#888888] bg-[#1E1E1E] rounded-2xl border border-dashed border-[#444444]">
            <Database className="w-8 h-8 text-[#666666] mb-1.5" />
            <p className="text-xs font-semibold text-[#CCCCCC]">Nenhum dado retornado</p>
            <p className="text-[11px] text-[#888888] mt-0.5">
              Monte sua consulta no painel central e execute a prévia.
            </p>
          </div>
        ) : currentView.rows.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-4 text-center text-xs text-[#CCCCCC] bg-[#1E1E1E] rounded-2xl border border-[#444444]">
            A consulta rodou com sucesso, mas retornou 0 linhas.
          </div>
        ) : (
          <div className="rounded-2xl border border-[#444444] overflow-hidden bg-[#1E1E1E] shadow-inner overflow-x-auto max-h-[400px]">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-[#8B1E2F] border-b border-[#6E1422] text-white">
                  <th className="py-2 px-2.5 text-[10px] font-bold text-[#FFA4AF] uppercase w-8 text-center">
                    #
                  </th>
                  {currentView.columns.map((col, idx) => (
                    <th key={idx} className="py-2 px-2.5 font-bold text-white text-[11px]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#383838] text-[#EAEAEA]">
                {currentView.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[#282828] transition-colors">
                    <td className="py-1.5 px-2 text-[10px] text-[#888888] text-center font-semibold bg-[#222222]">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-1.5 px-2.5 whitespace-nowrap text-[11px]">
                        {cell === null ? (
                          <span className="text-rose-400 italic font-semibold">NULL</span>
                        ) : typeof cell === 'number' ? (
                          <span className="text-amber-300 font-semibold">{cell}</span>
                        ) : (
                          <span>{String(cell)}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </aside>
  );
};
