import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PrimaryCTA } from './PrimaryCTA';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Suhba UI ErrorBoundary caught error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        style={{
          minHeight: '100dvh',
          backgroundColor: '#000000',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: "'Alexandria', sans-serif",
        }}
      >
        <div
          className="rim-card"
          style={{
            width: '100%',
            maxWidth: '360px',
            borderRadius: '24px',
            padding: '28px 22px',
            background:
              'linear-gradient(180deg, rgba(22, 22, 24, 0.96) 0%, rgba(12, 12, 14, 0.98) 100%)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            alignItems: 'center',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            حدث خطأ غير متوقع
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              lineHeight: 1.65,
              color: 'rgba(255, 255, 255, 0.68)',
            }}
          >
            تعذر عرض هذه الشاشة مؤقتاً. أعد تحميل الصفحة للمتابعة.
          </p>
          <div style={{ width: '100%', marginTop: '4px' }}>
            <PrimaryCTA
              label="إعادة تحميل الصفحة"
              variant="default"
              onClick={this.handleReload}
            />
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
