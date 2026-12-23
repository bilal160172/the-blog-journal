import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Editorial ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-[#FAF9F6] dark:bg-[#0B0B0B] text-[#0E0E0E] dark:text-[#F5F2EC]">
          <div className="max-w-lg w-full border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-8 sm:p-10">
            <p className="text-xs font-mono text-[#9A7B2C] dark:text-[#C9A84C] mb-3">
              The Blog Journal
            </p>
            <h1 className="font-serif text-3xl mb-4">Unable to display this edition</h1>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed mb-6">
              A temporary error interrupted rendering. Reload the page to restore your reading session.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 text-sm font-medium bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Return to Homepage
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
