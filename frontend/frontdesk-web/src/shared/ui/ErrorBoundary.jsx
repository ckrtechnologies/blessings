import { Component } from 'react';
import { Button } from './index';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      const msg = this.state.error?.message || 'An unexpected error occurred while rendering this screen.';
      return (
        <div style={{ padding: 32, maxWidth: 560, margin: '48px auto', background: '#ffffff', border: '1px solid #e1e6eb', borderRadius: 12 }}>
          <h2 style={{ margin: '0 0 8px', color: '#c62828' }}>Something went wrong</h2>
          <p style={{ margin: '0 0 18px', color: '#4b5563', fontSize: 14 }}>{msg}</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button
              size="sm"
              block={false}
              variant="outline"
              onClick={() => {
                this.setState({ error: null });
                window.history.back();
              }}
            >
              Go back
            </Button>
            <Button
              size="sm"
              block={false}
              onClick={() => {
                this.setState({ error: null });
                window.location.reload();
              }}
            >
              Reload page
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
