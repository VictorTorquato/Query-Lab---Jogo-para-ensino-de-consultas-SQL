import React from 'react';
import { HelpCircle, X, Table, Filter, GitMerge, ArrowUpDown, Play, CheckCircle2 } from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2C2C2C] border border-[#444444] w-full max-w-2xl rounded-3xl p-6 space-y-5 shadow-2xl text-[#EAEAEA] max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[#444444] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#8B1E2F] text-white shadow-sm">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Como Jogar - Guia da Plataforma</h2>
              <p className="text-xs text-[#AAAAAA]">Aprenda a construir consultas SQL conectando nós visuais</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#AAAAAA] hover:text-white rounded-xl bg-[#383838] hover:bg-[#444444] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-4 pr-1 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-2">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <div className="p-1 rounded bg-[#8B1E2F] text-white">
                <Table className="w-3.5 h-3.5" />
              </div>
              <span>1. Nó Selecionar Dados (FROM &amp; SELECT)</span>
            </div>
            <p className="text-[#CCCCCC] leading-relaxed">
              Todo fluxo começa selecionando uma tabela do banco de dados (ex: <code className="text-amber-300 font-mono">produtos</code> ou <code className="text-amber-300 font-mono">clientes</code>).
              Você pode projetar <strong>Todas as Colunas (*)</strong> ou desmarcar e clicar nas colunas específicas que deseja exibir no resultado.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-2">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <div className="p-1 rounded bg-[#B45309] text-white">
                <Filter className="w-3.5 h-3.5" />
              </div>
              <span>2. Nó Filtrar Dados (WHERE)</span>
            </div>
            <p className="text-[#CCCCCC] leading-relaxed">
              Filtre apenas as linhas que atendem a critérios específicos. Escolha a coluna, o operador de comparação (<code className="text-amber-300 font-mono">=</code>, <code className="text-amber-300 font-mono">&gt;=</code>, <code className="text-amber-300 font-mono">&lt;=</code>, <code className="text-amber-300 font-mono">!=</code>, ou <code className="text-amber-300 font-mono">LIKE</code>) e digite o valor de busca.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-2">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <div className="p-1 rounded bg-[#8B1E2F] text-white">
                <GitMerge className="w-3.5 h-3.5" />
              </div>
              <span>3. Nó Juntar Tabelas (INNER JOIN)</span>
            </div>
            <p className="text-[#CCCCCC] leading-relaxed">
              Combine dados de duas tabelas relacionadas através de chaves primárias e estrangeiras (ex: relacionar clientes com seus pedidos através de <code className="text-amber-300 font-mono">clientes.id = pedidos.cliente_id</code>).
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#444444] space-y-2">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <div className="p-1 rounded bg-[#555555] text-white">
                <ArrowUpDown className="w-3.5 h-3.5" />
              </div>
              <span>4. Nó Ordenar / Limitar (ORDER BY &amp; LIMIT)</span>
            </div>
            <p className="text-[#CCCCCC] leading-relaxed">
              Ordene seus dados de forma crescente (<code className="text-teal-300 font-mono">ASC</code>) ou decrescente (<code className="text-teal-300 font-mono">DESC</code>) por qualquer coluna numérica ou textual, e limite opcionalmente a quantidade de resultados exibidos.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#1E1E1E] border border-[#8B1E2F]/60 space-y-2">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <div className="p-1 rounded bg-[#8B1E2F] text-white">
                <Play className="w-3.5 h-3.5" />
              </div>
              <span>5. Execução em Tempo Real e Validação</span>
            </div>
            <p className="text-[#CCCCCC] leading-relaxed">
              Conforme você ajusta os nós, o SQL correspondente é compilado e mostrado no rodapé do canvas.
              Clique em <strong>Executar Prévia</strong> para rodar no motor SQLite WASM local, ou em <strong>Validar Solução</strong> na campanha para verificar se acertou o desafio e avançar de fase!
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#444444] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#8B1E2F] hover:bg-[#A32035] text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Entendi, vamos jogar!</span>
          </button>
        </div>
      </div>
    </div>
  );
};
