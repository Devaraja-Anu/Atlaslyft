import { Component, type ErrorInfo, type ReactNode } from 'react'
import { exportJSON } from '../lib/export'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Atlaslyft ErrorBoundary:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center gap-4 bg-(--bg) text-(--text)">
        <h1
          className="text-2xl font-black uppercase tracking-wider"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Something went wrong
        </h1>
        <p className="text-sm text-(--muted) max-w-sm">
          {this.state.error.message || 'An unexpected error occurred.'}
        </p>
        <div className="flex gap-3 mt-2">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2.5 chamfer-tl-sm bg-(--accent) text-[#131415] font-mono font-bold uppercase tracking-wider text-xs cursor-pointer"
          >
            Reload App
          </button>
          <button
            onClick={() => void exportJSON()}
            className="p-px chamfer-tl-sm bg-(--border) hover:bg-(--accent)/60 transition-colors cursor-pointer"
          >
            <span className="block px-4 py-2.5 chamfer-tl-sm bg-(--surface2) text-(--text) font-mono font-bold uppercase tracking-wider text-xs">
              Export Backup
            </span>
          </button>
        </div>
      </div>
    )
  }
}
