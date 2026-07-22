import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthForm } from './AuthForm';

interface LoginScreenProps {
  onAuthenticated: () => void;
}

export function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <AuthForm
        mode={mode}
        onToggleMode={() =>
          setMode(current => (current === 'login' ? 'register' : 'login'))
        }
        onSuccess={onAuthenticated}
      />
    </SafeAreaView>
  );
}
