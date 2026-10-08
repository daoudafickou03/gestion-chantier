import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/auth/LoginScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import AppTabNavigator from './AppTabNavigator';
import { colors } from '../lib/theme';
import { withSafeTop } from '../components/ui/withSafeTop';

// Ces deux écrans sont rendus en dehors de tout navigateur (avant
// connexion), donc en dehors du correctif appliqué dans AppTabNavigator.tsx.
const SafeLoginScreen = withSafeTop(LoginScreen);
const SafeForgotPasswordScreen = withSafeTop(ForgotPasswordScreen);

type AuthScreen = 'login' | 'forgot-password';

export default function RootNavigator() {
  const { session, isLoading } = useAuth();
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!session) {
    if (authScreen === 'forgot-password') {
      return (
        <SafeForgotPasswordScreen onBackToLogin={() => setAuthScreen('login')} />
      );
    }
    return (
      <SafeLoginScreen
        onNavigateToForgotPassword={() => setAuthScreen('forgot-password')}
      />
    );
  }

  // Session valide : accès à l'application principale.
  return (
    <NavigationContainer>
      <AppTabNavigator />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});