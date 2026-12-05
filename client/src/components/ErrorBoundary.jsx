import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-3xl bg-sand-100 p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">TravelEase Notice</p>
          <h2 className="mt-2 font-editorial text-3xl text-ocean-950">Something shifted off course</h2>
          <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-ivory-100">
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
