import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { Level } from '../types/game';

interface ConceptModalProps {
  isOpen: boolean;
  onClose: () => void;
  level: Level;
}

export const ConceptModal: React.FC<ConceptModalProps> = ({ isOpen, onClose, level }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2C2C2C] border border-[#444444] w-full max-w-lg rounded-3xl p-6 space-y-4 shadow-2xl text-[#EAEAEA]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#8B1E2F] text-white shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Guia Teórico: {level.title}</h2>
              <p className="text-xs text-[#AAAAAA]">Conceitos aplicados nesta fase</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-[#AAAAAA] hover:text-white rounded-xl bg-[#383838] hover:bg-[#444444] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-[#CCCCCC] max-h-96 overflow-y-auto pr-1">
          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-1.5">
            <div className="font-bold text-amber-400 text-xs">Conceitos Envolvidos:</div>
            <div className="flex flex-wrap gap-1.5">
              {level.conceptsTaught.map((c, i) => (
                <span key={i} className="px-2 py-0.5 rounded-md bg-[#8B1E2F] text-white border border-[#6E1422] font-mono text-[11px]">
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-1.5">
            <div className="font-bold text-[#FFA4AF] text-xs">Gabarito Conceitual Esperado:</div>
            <pre className="p-2.5 rounded-xl bg-[#242424] text-amber-300 font-mono text-xs overflow-x-auto border border-[#383838]">
              {level.expectedSql}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
