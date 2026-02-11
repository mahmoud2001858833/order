/* eslint-disable react-native/no-inline-styles */
import 'react-native-get-random-values';
import React, { useEffect } from 'react';
import { SafeAreaView, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import SystemNavigationBar from 'react-native-system-navigation-bar';

import AppN from './src/navigation/AppN';
import Splash from './src/screens/Splash';
import AuthN from './src/navigation/AuthN';
import { CustomText } from './src/components';
import { colors } from './src/assets/style/colors';
import { initializeLanguage } from './src/assets/constants';
import { NetworkProvider, useNetwork } from './src/context/NetworkStatus';
import NotificationHandler from './src/assets/constants/Firebase/NotificationHandler';
import { useAppTranslation } from './src/context';
import Toast from 'react-native-toast-message';

const Stack = createStackNavigator();

const MainNavigator = () => (
  <Stack.Navigator
    screenOptions={{ headerShown: false, detachInactiveScreens: true }}
  >
    <Stack.Screen name="Splash" component={Splash} />
    <Stack.Screen name="AuthN" component={AuthN} />
    <Stack.Screen name="AppN" component={AppN} />
  </Stack.Navigator>
);

const NoInternetScreen = ({ t }) => {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
      }}
    >
      <MaterialIcons name="wifi-off" color={colors.primary} size={70} />
      <CustomText variant="h2" style={{ color: colors.primary }} align="center">
        {t('app.noInternetConnection')}
      </CustomText>
    </View>
  );
};

const AppContent = () => {
  const { t } = useAppTranslation();
  const isConnected = useNetwork();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <NotificationHandler />
      {isConnected ? <MainNavigator /> : <NoInternetScreen t={t} />}
    </SafeAreaView>
  );
};

const App = () => {
  useEffect(() => {
    initializeLanguage();
    SystemNavigationBar.navigationHide();
  }, []);

  return (
    <NavigationContainer>
      <NetworkProvider>
        <AppContent />
        <Toast />
      </NetworkProvider>
    </NavigationContainer>
  );
};

export default App;
