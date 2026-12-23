import { Text } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useSession } from '../../src/state/store';
import { color, headingCovers, headingFamily, weight } from 'melda-shared/ui/tokens';

// A lesson or quiz opened directly (a link, a refresh) still gets Home beneath it,
// so its header has a back button.
export const unstable_settings = { initialRouteName: '(tabs)' };

// The student EXPERIENCE stack. Guards the whole surface: no token -> back to the
// login screen. The (tabs) group (Home / Saved) owns its own tab-bar chrome, so it
// hides this header; the pushed detail screens (lesson, quiz) sit ABOVE the bar and
// get the styled native header with a back button, reachable from either tab.
export default function StudentStack() {
  const token = useSession((s) => s.token);
  const currentClass = useSession((s) => s.currentClass);
  if (!token) return <Redirect href="/" />;
  if (!currentClass) return <Redirect href="/join-class" />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.appBg },
        headerShadowVisible: false,
        headerTintColor: color.accent,
        headerTitle: HeaderTitle,
        contentStyle: { backgroundColor: color.appBg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

/**
 * The top bar's title. Set in one face as a whole: a name with a letter the heading
 * typeface lacks, such as Ọ, falls back to the system face rather than mixing two.
 */
function HeaderTitle({ children }: { children: string }) {
  const covered = headingCovers(children);
  return (
    <Text
      role="heading"
      aria-level={1}
      numberOfLines={1}
      style={{
        color: color.ink,
        fontSize: 18,
        fontFamily: covered ? headingFamily : 'System',
        fontWeight: covered ? undefined : weight.bold,
      }}
    >
      {children}
    </Text>
  );
}
