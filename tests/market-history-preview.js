// Browser-only test entry. Fixtures are supplied by the Playwright test, never by the app.
import React from 'react';
import { registerRootComponent } from 'expo';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
// Exercise the public Market page without initializing native Firebase in this web harness.
Constants.executionEnvironment = 'storeClient';
const MarketScreen = require('../screens/MarketScreen').default;
const Stack = createNativeStackNavigator();
function Preview() {
  return <SafeAreaProvider><NavigationContainer><Stack.Navigator><Stack.Screen name="Market" component={MarketScreen} /></Stack.Navigator></NavigationContainer></SafeAreaProvider>;
}
registerRootComponent(Preview);
