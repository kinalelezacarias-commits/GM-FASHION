import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-[#FBF2F0] px-6 text-center text-[#171515]">
          <p className="text-xs tracking-[0.22em] text-[#987842]">GM FASHION</p>
          <h1 className="mt-3 font-serif-display text-4xl">Algo não correu como esperado</h1>
          <p className="mt-3 max-w-md text-sm text-[#5E5250]">
            Lamentamos o incómodo. Por favor, recarregue a página para continuar a explorar a boutique.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 border border-[#C5A46D]/60 bg-[#171515] px-7 py-3 text-xs font-medium tracking-[0.1em] text-[#FAF8F5] hover:bg-[#987842] transition-colors"
          >
            Recarregar página
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
