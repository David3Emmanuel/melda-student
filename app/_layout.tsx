import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Loading } from 'melda-shared/ui/components';
import { headingFamily } from 'melda-shared/ui/tokens';
import { useSession } from '../src/state/store';

// Root shell. Before rendering any route we hydrate the saved session (JWT) from
// storage and hand the token to the API client; until that resolves we hold a
// splash so a valid session never flashes the login screen. Auth-based routing
// lives in the routes themselves: `index` redirects in when a token exists, the
// `(student)` group redirects out when it doesn't.
export default function RootLayout() {
  const hydrated = useSession((s) => s.hydrated);
  const hydrate = useSession((s) => s.hydrate);

  // The web shows its fallback face until the font lands, so a slow connection never
  // waits on it. Native reads it from the app bundle and waits, since text drawn
  // before a font is registered keeps the wrong face. A failed load falls through.
  const [fontLoaded, fontError] = useFonts({
    [headingFamily]: require('../assets/fonts/Fredoka-SemiBold.ttf'),
  });
  const fontReady = Platform.OS === 'web' || fontLoaded || fontError !== null;

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {hydrated && fontReady ? (
        <Stack screenOptions={{ headerShown: false, title: 'MELDA Student' }} />
      ) : (
        <Loading label="Loading MELDA" />
      )}
    </SafeAreaProvider>
  );
}
