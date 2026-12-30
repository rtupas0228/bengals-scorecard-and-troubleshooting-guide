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
      message: error?.message || 'An unexpected application error occurred.'
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#eef2f7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#d5deeb] rounded-2xl p-6 space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.09em] text-[#9b2c2c]">
              Application Error
            </p>
            <h1 className="text-xl font-extrabold text-[#17243a]">
              Something went wrong while loading the dashboard
            </h1>
            <p className="text-sm text-[#495d77] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer"
            >
              Reload Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
