import React from 'react';

/**
 * Global safety net: if any page throws during render, React would otherwise
 * unmount the whole tree and leave a dead white page. This shows a readable
 * error with a way back instead.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[ui] render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ maxWidth: 560, margin: '15vh auto', padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
          <p style={{ fontSize: 12, letterSpacing: 2, color: '#888' }}>SOMETHING WENT WRONG</p>
          <h1 style={{ fontSize: 24, margin: '12px 0' }}>This page failed to load</h1>
          <p style={{ color: '#555', fontSize: 14 }}>{String(this.state.error?.message || 'Unknown error')}</p>
          <div style={{ marginTop: 20, display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              style={{ padding: '10px 20px', borderRadius: 8, border: '1px solid #ccc', cursor: 'pointer' }}
            >
              Try again
            </button>
            <a href="/" style={{ padding: '10px 20px', borderRadius: 8, background: '#1e1b4b', color: '#fff', textDecoration: 'none' }}>
              Back home
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
