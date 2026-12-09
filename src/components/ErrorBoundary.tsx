import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Magic Bloom Error Boundary caught:', error, errorInfo);
  }

  public render(): React.ReactNode {
    const self: any = this;
    if (self.state.hasError) {
      if (self.props.fallback) {
        return self.props.fallback;
      }
      return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          role="alert"
          aria-live="assertive"
        >
          <div className="glass-panel bg-[#331566] border-2 border-[#ba1a1a] rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-2xl font-black text-[#ba1a1a] mb-2">Oyun Hatası</h3>
            <p className="text-xs text-[#cbc3d7] mb-4">
              {self.state.error?.message || 'Beklenmeyen bir hata oluştu.'}
            </p>
            <button
              onClick={() => {
                self.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="w-full py-3 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase cursor-pointer"
            >
              Yeniden Yükle
            </button>
          </div>
        </div>
      );
    }
    return self.props.children;
  }
}
