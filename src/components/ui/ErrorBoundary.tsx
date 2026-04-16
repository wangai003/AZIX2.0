import React from 'react';

type Props = { children: React.ReactNode };

export default class ErrorBoundary extends React.Component<Props, { hasError: boolean; error?: any }> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, info: any) {
    console.error('ErrorBoundary caught', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-red-50 text-red-700 rounded">
          <h3 className="font-bold">Something went wrong</h3>
          <pre className="text-sm mt-2">{String(this.state.error)}</pre>
          <div className="mt-2 text-xs text-zinc-500">Open DevTools console for full stack trace.</div>
        </div>
      );
    }
    return this.props.children;
  }
}
