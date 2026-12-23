import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthLayout, Button, Input, Tabs, Txt } from 'melda-shared/ui/components';
import { color, sp } from 'melda-shared/ui/tokens';
import { api, ApiError } from '../src/api/client';
import { useSession } from '../src/state/store';

const DEMO_EMAIL = __DEV__ ? 's1@melda.africa' : '';
const DEMO_PASSWORD = __DEV__ ? 'melda' : '';

// The front door of the student app. Sign in with an existing account, or create
// one (production is seeded with nothing). A live session skips straight through;
// a signed-in student with no class yet lands on the join-code flow.
export default function Login() {
  const token = useSession((s) => s.token);
  const signIn = useSession((s) => s.signIn);
  const signOut = useSession((s) => s.signOut);
  const router = useRouter();

  const wide = useWindowDimensions().width >= 900;
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  // Prefilled with the backend's seeded demo student so a developer signs in with
  // one tap. Dev builds only: production has no demo accounts. Student logins are <id>@melda.africa; see melda-backend's seed.
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (token) return <Redirect href="/(student)" />;

  const switchMode = (next: 'in' | 'up') => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    // Keep what was typed; only the dev-build demo login is swapped out and back.
    if (next === 'up' && email === DEMO_EMAIL) {
      setEmail('');
      setPassword('');
    } else if (next === 'in' && !email) {
      setEmail(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
    }
  };

  const ready = !!email.trim() && !!password && (mode === 'in' || !!name.trim());

  const submit = async () => {
    // The keyboard's return key gets here without the button's disabled state.
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const auth =
        mode === 'in'
          ? await api.login({ email: email.trim(), password, role: 'student' })
          : await api.signup({ name: name.trim(), email: email.trim(), password, role: 'student' });
      const klass = await signIn(auth);
      if (!klass) {
        router.replace('/join-class');
        return;
      }
      router.replace('/(student)');
    } catch (e) {
      // Clear any half-set token so a failed attempt leaves a clean signed-out state.
      signOut();
      setError(
        e instanceof ApiError
          ? mode === 'in' && e.status === 401
            ? "That email and password don't match. Check them and try again."
            : e.message
          : "Can't connect to MELDA right now. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      headline="Get unstuck, one idea at a time"
      points={[
        'Read the lessons your teacher shares.',
        'Ask MELDA to explain any part another way.',
        'Take short reviews and see what to go over.',
      ]}
      footer="Teaching a class? Use the MELDA teacher app."
    >
      <StatusBar style={wide ? 'dark' : 'light'} />
      <View style={{ gap: sp.lg }}>
        <View style={{ gap: sp.xs }}>
          <Txt variant="h1">{mode === 'in' ? 'Welcome back' : 'Create your account'}</Txt>
          <Txt variant="small" c={color.inkMuted}>
            {mode === 'in'
              ? 'Sign in to your student account.'
              : 'Next, you will join your class with the code from your teacher.'}
          </Txt>
        </View>
        <Tabs
          options={[
            { value: 'in', label: 'Sign in' },
            { value: 'up', label: 'Create account' },
          ]}
          value={mode}
          onChange={switchMode}
          disabled={busy}
        />
        {mode === 'up' ? (
          <Input
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            autoComplete="name"
            editable={!busy}
          />
        ) : null}
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          editable={!busy}
        />
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={mode === 'up' ? 'At least 6 characters' : undefined}
          secureTextEntry
          onSubmitEditing={submit}
          autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
          textContentType={mode === 'up' ? 'newPassword' : 'password'}
          editable={!busy}
        />
        {error ? (
          <Txt variant="small" c={color.struggleInk}>
            {error}
          </Txt>
        ) : null}
        <Button
          title={mode === 'in' ? 'Sign in' : 'Create account'}
          icon="next"
          loading={busy}
          disabled={!ready}
          onPress={submit}
        />
      </View>
    </AuthLayout>
  );
}
