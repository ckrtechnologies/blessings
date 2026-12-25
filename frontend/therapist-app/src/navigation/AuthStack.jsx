import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import T02Login from '@features/onboarding/screens/T02Login';
import { stackScreenOptions } from './options';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T02_LOGIN} component={T02Login} />
    </Stack.Navigator>
  );
}
