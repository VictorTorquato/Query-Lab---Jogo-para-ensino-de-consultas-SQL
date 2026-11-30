import React, { Component, ErrorInfo, ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Erro inesperado na interface:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen bg-[#242424] text-white flex flex-col items-center justify-center p-6 select-none font-sans">
          <div className="max-w-md w-full p-6 rounded-3xl bg-[#2C2C2C] border border-rose-600/60 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#8B1E2F] flex items-center justify-center text-2xl shadow-md">
              ⚠️
            </div>
            <h2 className="text-base font-bold text-white">Ops, ocorreu uma instabilidade na interface</h2>
            <p className="text-xs text-[#CCCCCC] leading-relaxed">
              O aplicativo identificou uma falha temporária. Clique no botão abaixo para restaurar o estado limpo.
            </p>
            <div className="pt-2 flex gap-2 justify-center">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#8B1E2F] hover:bg-[#A32035] text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
              >
                Recarregar Aplicação
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
