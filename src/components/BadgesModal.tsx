import React from 'react';
import { Trophy, X, CheckCircle2 } from 'lucide-react';
import { allBadges } from '../data/badges';

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  earnedBadges: string[];
}

export const BadgesModal: React.FC<BadgesModalProps> = ({ isOpen, onClose, earnedBadges }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2C2C2C] border border-[#444444] w-full max-w-lg rounded-3xl p-6 space-y-5 shadow-2xl text-[#EAEAEA]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#8B1E2F] text-white shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Galeria de Conquistas</h2>
              <p className="text-xs text-[#AAAAAA]">Medalhas desbloqueadas durante a jornada</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-[#AAAAAA] hover:text-white rounded-xl bg-[#383838] hover:bg-[#444444] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {allBadges.map((badge) => {
            const isUnlocked = earnedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isUnlocked
                    ? 'bg-[#1E1E1E] border-amber-500/60 shadow-md'
                    : 'bg-[#222222] border-[#383838] opacity-50 grayscale'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="text-2xl">{badge.icon}</span>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <h4 className="text-xs font-bold text-white">{badge.title}</h4>
                      {isUnlocked && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                    </div>
                    <p className="text-[11px] text-[#CCCCCC] leading-snug">{badge.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
