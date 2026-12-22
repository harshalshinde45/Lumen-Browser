import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error(`[ErrorBoundary:${this.props.name || 'Component'}]`, error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] h-full min-h-[120px]">
          <AlertTriangle size={22} className="text-amber-400 mb-2" />
          <div className="text-xs font-semibold mb-1">
            {this.props.name ? `${this.props.name} encountered an error` : 'Something went wrong'}
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mb-3 max-w-xs truncate">
            {this.state.error?.message || 'Unexpected rendering error'}
          </div>
          <button
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--accent)] text-[var(--text-inverse)] hover:opacity-90 transition-opacity"
          >
            <RefreshCw size={11} /> Recover
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
