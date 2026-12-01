import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info.componentStack);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f8f9ff] dark:bg-[#080e1a] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#0f172a] border border-[#e5eeff] dark:border-[#1e293b] rounded-2xl p-6 shadow-xl text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">error</span>
            </div>
            <h2 className="font-jakarta text-lg font-extrabold text-[#061343] dark:text-white">
              Something went wrong
            </h2>
            <p className="font-inter text-xs text-[#45464f] dark:text-slate-300 leading-relaxed break-words max-w-full">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-1 px-5 py-2.5 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-xs font-bold cursor-pointer transition-colors"
            >
              Reload SmartCampus
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
