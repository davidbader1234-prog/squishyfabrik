import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ein unerwarteter Fehler ist aufgetreten.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0d0806] text-[#faf3e8] p-6">
          <div className="liquid-glass-panel max-w-md w-full rounded-3xl p-6 text-center space-y-3">
            <h2 className="font-display text-2xl font-semibold text-amber-100">
              Kaminabend wird neu geladen
            </h2>
            <p className="text-xs text-amber-100/75 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl text-xs font-medium bg-amber-300/20 hover:bg-amber-300/30 text-amber-50 transition-colors"
            >
              Neu laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
