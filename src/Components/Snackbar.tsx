import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../Themes/ThemeContextProvider';
import ThemedText from './ThemedText';

const SNACKBAR_DURATION_MS = 4000;

export type SnackbarMessage = {
  id: number;
  text: string;
};

type SnackbarProps = {
  message: SnackbarMessage | null;
};

function Snackbar({ message }: SnackbarProps) {
  const { currentTheme } = useTheme();
  const [visibleText, setVisibleText] = useState<string | null>(null);

  useEffect(() => {
    if (message === null) {
      setVisibleText(null);
      return;
    }

    setVisibleText(message.text);

    const timeout = setTimeout(() => {
      setVisibleText(null);
    }, SNACKBAR_DURATION_MS);

    return () => {
      clearTimeout(timeout);
    };
  }, [message]);

  if (visibleText === null) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[styles.snackbar, { backgroundColor: currentTheme.inverseSurface }]}
    >
      <ThemedText
        style={[styles.text, { color: currentTheme.inverseOnSurface }]}
        title={visibleText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  snackbar: {
    borderRadius: 4,
    bottom: 48,
    left: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    position: 'absolute',
    right: 8,
  },
  text: {
    fontSize: 14,
  },
});

export default Snackbar;
