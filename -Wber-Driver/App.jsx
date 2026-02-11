/* eslint-disable react-native/no-inline-styles */
// import 'react-native-get-random-values';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import SystemNavigationBar from 'react-native-system-navigation-bar';

import AppN from './src/navigation/AppN';
import Splash from './src/screens/Splash';
import AuthN from './src/navigation/AuthN';
import { CustomText, GlobalTripModal } from './src/components';
import { colors } from './src/assets/style/colors';
import { initializeLanguage } from './src/assets/constants';
import { NetworkProvider, useNetwork } from './src/context/NetworkStatus';
import { useAppTranslation } from './src/context/useTranslation';
import NotificationHandler from './src/assets/Firebase/NotificationHandler';
import Toast from 'react-native-toast-message';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { TripModalProvider } from './src/context';
import { getStoreJsonData } from './src/assets/Storage/storage';
import LocationTracker from './src/assets/Firebase/LocationTracker';
import { PendingApproval } from './src/screens/Auth';

const Stack = createStackNavigator();

const MainNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Splash" component={Splash} />
    <Stack.Screen name="AuthN" component={AuthN} />
    <Stack.Screen name="AppN" component={AppN} />
    <Stack.Screen name="PendingApproval" component={PendingApproval} />
  </Stack.Navigator>
);

const NoInternetScreen = () => {
  const { t } = useAppTranslation();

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
  const isConnected = useNetwork();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      {isConnected ? <MainNavigator /> : <NoInternetScreen />}
    </SafeAreaView>
  );
};

const App = () => {
  const [driverId, setDriverId] = useState(null);
  useEffect(() => {
    initializeLanguage();
    SystemNavigationBar.navigationHide();
  }, []);

  useEffect(() => {
    async function createChannel() {
      await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        sound: 'default',
        importance: AndroidImportance.HIGH,
      });
    }
    const data = async () => {
      const driverId = await getStoreJsonData('driver_id');
      setDriverId(driverId);
      createChannel();
    };
    data();
  }, []);

  return (
    <TripModalProvider>
      <NavigationContainer>
        <NetworkProvider>
          <NotificationHandler />
          <AppContent />
          <GlobalTripModal />
          <Toast />
          <LocationTracker driverId={driverId} />
        </NetworkProvider>
      </NavigationContainer>
    </TripModalProvider>
  );
};

export default App;
