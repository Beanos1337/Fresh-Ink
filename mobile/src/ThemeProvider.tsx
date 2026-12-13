import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, Appearance, Platform, useColorScheme } from 'react-native';
import { dark, light, type Preference } from './theme';

const storageKey = 'fresh-ink.theme';
const native = Platform.OS !== 'web';
if (native) void SplashScreen.preventAutoHideAsync().catch(console.warn);

type Theme = {
  scheme: 'light' | 'dark';
  preference: Preference;
  choose: (value: Preference) => void;
};

const ThemeContext = createContext<Theme | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('Missing ThemeProvider');
  return theme;
}

function applyPreference(value: Preference) {
  if (native) Appearance.setColorScheme(value === 'system' ? 'auto' : value);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreference] = useState<Preference | null>(null);
  const system = useColorScheme();
  const scheme = preference === 'dark' || (preference === 'system' && system === 'dark') ? 'dark' : 'light';

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).catch(() => null).then(saved => {
      if (!active) return;
      const initial = saved === 'light' || saved === 'dark' ? saved : 'system';
      applyPreference(initial);
      setPreference(initial);
    });
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    if (!preference) return;
    const background = (scheme === 'dark' ? dark : light).background;
    if (native) {
      void SystemUI.setBackgroundColorAsync(background).catch(console.warn);
    } else {
      document.documentElement.style.colorScheme = scheme;
      document.documentElement.style.backgroundColor = background;
    }
  }, [scheme, preference]);

  function choose(value: Preference) {
    applyPreference(value);
    setPreference(value);
    AsyncStorage.setItem(storageKey, value).catch(() => {
      const message = 'Temat gäller nu men kunde inte sparas till nästa start.';
      if (native) Alert.alert('Tema', message);
      else window.alert(message);
    });
  }

  if (!preference) return null;
  return <ThemeContext.Provider value={{ scheme, preference, choose }}>{children}</ThemeContext.Provider>;
}

export function revealApp() {
  if (native) SplashScreen.hide();
}
