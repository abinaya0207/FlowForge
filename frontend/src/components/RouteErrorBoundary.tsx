import { Component, type ReactNode } from 'react'

export default class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <section role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-900">
      <h1 className="font-semibold">This page could not load.</h1>
      <button className="mt-2 text-sm underline" onClick={() => window.location.reload()}>Reload page</button>
    </section>
  }
}
