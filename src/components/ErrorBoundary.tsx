import { Component, type ReactNode } from 'react';

/** Keeps the menu usable if one page fails to draw. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="rounded-lg border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-semibold">This page could not be shown</h1>
        <p className="mt-2 max-w-[60ch] text-slate-600">Your records are still saved in this browser. Reload the page. If it happens again, use “Reset demo” in Organisation settings.</p>
        <button type="button" className="mt-5 h-11 rounded-md bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700" onClick={() => location.reload()}>Reload page</button>
      </div>
    );
  }
}
