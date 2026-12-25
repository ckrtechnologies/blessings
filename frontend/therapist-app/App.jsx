import React from 'react';
import { StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Provider as ReduxProvider } from 'react-redux';
import { store } from '@store';
import { ToastHost } from '@shared/ui';
import RootNavigator from '@navigation/RootNavigator';
import { navigationRef } from '@navigation/navigationRef';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <KeyboardProvider statusBarTranslucent>
          <ReduxProvider store={store}>
            <BottomSheetModalProvider>
              <NavigationContainer ref={navigationRef}>
                <RootNavigator />
                <ToastHost />
              </NavigationContainer>
            </BottomSheetModalProvider>
          </ReduxProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
