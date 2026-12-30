import { Component, type ErrorInfo, type ReactNode } from 'react'

/** If a page crashes, show a way out instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="center">
        <div className="card empty" role="alert">
          <h1>Something went wrong</h1>
          <p className="muted">This page could not be shown. Reloading usually helps.</p>
          <button onClick={() => window.location.assign('/')}>Back to the shop</button>
        </div>
      </div>
    )
  }
}
