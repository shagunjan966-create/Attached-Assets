import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppProvider } from '@/context/AppContext';
import { initAppIfNeeded } from '@/utils/storage';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AuthGate() {
  const { user, isLoading, hasAccounts } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!user) {
      if (!hasAccounts) {
        // First launch: no accounts yet → create admin account
        router.replace('/(auth)/signup');
      } else {
        // Accounts exist but not logged in → login
        if (!inAuthGroup) router.replace('/(auth)/login');
      }
    } else if (inAuthGroup) {
      // Already logged in, leave auth screens
      router.replace('/(tabs)');
    }
  }, [user, isLoading, hasAccounts, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="teacher/[id]" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="teacher/add" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="leaves/index" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="leaves/apply" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="reports/index" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="ai/index" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="notifications/index" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="settings/index" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="admin/index" options={{ headerShown: false, presentation: 'card' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    // Wipe old mock data on first run with v3 key
    initAppIfNeeded();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AppProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <AuthGate />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </AppProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
