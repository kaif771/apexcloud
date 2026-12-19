import React from 'react';
import { AuthProvider } from '@/hooks/useAuth';
import { ExchangeStateProvider } from '@/hooks/useExchangeState';
import { ToastProvider } from '@/hooks/useToast';
import { AppRouter } from '@/routes/AppRouter';

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <ExchangeStateProvider>
          <AppRouter />
        </ExchangeStateProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
