import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

export default function SignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signup, hasAccounts } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const topPad = Platform.OS === 'web' ? 0 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  // First account ever = admin, rest = teacher
  const isFirstAccount = !hasAccounts;

  const validate = (): boolean => {
    if (!name.trim()) { setError('Full name is required'); return false; }
    if (!email.trim()) { setError('Email is required'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address'); return false;
    }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return false; }
    if (password !== confirmPassword) { setError('Passwords do not match'); return false; }
    return true;
  };

  const handleSignup = async () => {
    setError('');
    if (!validate()) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setIsLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const result = await signup(name.trim(), email.trim(), password);
    setIsLoading(false);
    if (!result.success) {
      setError(result.error ?? 'Signup failed');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    // On success, AuthGate auto-redirects to /(tabs)
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={['#1B2A4A', '#243B68']}
        style={[styles.hero, { paddingTop: topPad + 40 }]}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Feather name="award" size={34} color="#F59E0B" />
          </View>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(180).springify()} style={styles.heroTitle}>
          Sankalp Tutorials
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(250).springify()} style={styles.heroSub}>
          {isFirstAccount ? 'Create your admin account to get started' : 'Create your account'}
        </Animated.Text>

        {isFirstAccount && (
          <Animated.View entering={FadeInDown.delay(320).springify()} style={styles.adminBadge}>
            <Feather name="shield" size={13} color="#F59E0B" />
            <Text style={styles.adminBadgeText}>First account · Administrator role</Text>
          </Animated.View>
        )}
      </LinearGradient>

      <Animated.View
        entering={FadeInUp.delay(200).springify()}
        style={[styles.card, { backgroundColor: colors.card }]}
      >
        <KeyboardAwareScrollView
          bottomOffset={20}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottomPad + 20 }}
        >
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Create Account</Text>
          <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>
            {isFirstAccount
              ? 'This will be the administrator account for your institute.'
              : 'Fill in your details to register.'}
          </Text>

          {/* Full name */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Full Name *</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="user" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={name}
              onChangeText={t => { setName(t); setError(''); }}
              placeholder="e.g. Rahul Sharma"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
            />
          </View>

          {/* Email */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Email *</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="mail" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={email}
              onChangeText={t => { setEmail(t); setError(''); }}
              placeholder="your@email.com"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Password *</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="lock" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={password}
              onChangeText={t => { setPassword(t); setError(''); }}
              placeholder="Min. 6 characters"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowPassword(p => !p)} hitSlop={8}>
              <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          {/* Confirm password */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Confirm Password *</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="lock" size={18} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={confirmPassword}
              onChangeText={t => { setConfirmPassword(t); setError(''); }}
              placeholder="Repeat password"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              onSubmitEditing={handleSignup}
              returnKeyType="go"
            />
          </View>

          {error ? (
            <View style={[styles.errorWrap, { backgroundColor: colors.destructiveLight }]}>
              <Feather name="alert-circle" size={14} color={colors.destructive} />
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.signupBtn, { backgroundColor: colors.accent }, isLoading && styles.disabled]}
            onPress={handleSignup}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#FFFFFF" size="small" />
              : <Text style={styles.signupBtnText}>
                  {isFirstAccount ? 'Create Admin Account' : 'Create Account'}
                </Text>
            }
          </TouchableOpacity>

          {hasAccounts && (
            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
                Already have an account?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
                <Text style={[styles.footerLink, { color: colors.accent }]}>Sign In</Text>
              </TouchableOpacity>
            </View>
          )}
        </KeyboardAwareScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingBottom: 52, alignItems: 'center' },
  logoWrap: { marginBottom: 14 },
  logoCircle: {
    width: 68, height: 68, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  heroTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: 0.3 },
  heroSub: {
    fontSize: 13, fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)', marginTop: 4,
    textAlign: 'center', paddingHorizontal: 32,
  },
  adminBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(245,158,11,0.15)',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    marginTop: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)',
  },
  adminBadgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: '#F59E0B' },
  card: {
    flex: 1, marginTop: -28,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 24, paddingTop: 28,
  },
  cardTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  cardSub: { fontSize: 13, fontFamily: 'Inter_400Regular', marginBottom: 20, lineHeight: 18 },
  label: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 8, marginTop: 4 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, marginBottom: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', height: '100%' },
  errorWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, padding: 12, marginBottom: 14,
  },
  errorText: { fontSize: 13, fontFamily: 'Inter_500Medium', flex: 1 },
  signupBtn: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  signupBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  disabled: { opacity: 0.6 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 22 },
  footerText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  footerLink: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
