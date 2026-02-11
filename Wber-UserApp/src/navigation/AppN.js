/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { Alert, Image, Linking } from 'react-native';
import RNRestart from 'react-native-restart';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { changeLanguage, i18n } from '../assets/constants';
import { createStackNavigator } from '@react-navigation/stack';
import { createDrawerNavigator } from '@react-navigation/drawer';

import {
  CancelRide,
  ChangePassword,
  ChatSupport,
  Home,
  LocationPicker,
  MyAccount,
  MyCoupons,
  MyRides,
  Notifications,
  Payment,
  PrivacyPolicy,
  RideTracking,
  Searching,
  SupportMainPage,
  TrackingTrip,
} from '../screens/App';
import { colors } from '../assets/style/colors';
import { removeStoreData } from '../assets/Storage/storage';
import { CustomText } from '../components';
import { logout } from '../hook/api';

const Drawer = createDrawerNavigator();
const Stack = createStackNavigator();

function MainDrawerNavigator() {
  const handleLogout = async () => {
    try {
      await logout();
      await removeStoreData('is_Auth');
      RNRestart.restart();
    } catch (error) {
      console.log('error :', error);
      await removeStoreData('is_Auth');
      RNRestart.restart();
    }
  };

  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        detachInactiveScreens: true,
        drawerStyle: {
          backgroundColor: '#fff',
          width: 240,
        },
      }}
    >
      {[
        {
          name: 'Home',
          component: Home,
          icon: 'home',
          label: 'Home',
          label_ar: 'الرئيسية',
        },
        {
          name: 'MyRides',
          component: MyRides,
          icon: 'car-sport',
          label: 'My Rides',
          label_ar: 'رحلاتي',
        },
        {
          name: 'Notifications',
          component: Notifications,
          icon: 'notifications',
          label: 'Notifications',
          label_ar: 'الإشعارات',
        },
        // {
        //   name: 'MyCoupons',
        //   component: MyCoupons,
        //   icon: 'ticket',
        //   label: 'My Coupons',
        //   label_ar: 'كوبوناتي',
        // },
        {
          name: 'MyAccount',
          component: MyAccount,
          icon: 'person',
          label: 'My Account',
          label_ar: 'حسابي',
        },
        // {
        //   name: 'Feedback',
        //   component: Feedback,
        //   icon: 'chatbox-ellipses',
        //   label: 'Give us a Feedback',
        //   label_ar: 'شاركينا رأيكِ',
        // },
        {
          name: 'SupportMainPage',
          component: SupportMainPage,
          Micon: 'face-agent',
          label: 'Support',
          label_ar: 'الدعم',
        },
      ].map(({ name, component, icon, Micon, label, label_ar }) => (
        <Drawer.Screen
          key={name}
          name={name}
          component={component}
          options={{
            drawerIcon: ({ size, focused }) => (
              <>
                {icon && (
                  <Ionicons
                    name={focused ? icon : `${icon}-outline`}
                    size={size * 1.2}
                    color={focused ? colors.primary : '#414141'}
                  />
                )}
                {Micon && (
                  <MaterialCommunityIcons
                    name={Micon}
                    size={size * 1.2}
                    color={focused ? colors.primary : '#414141'}
                  />
                )}
              </>
            ),
            drawerLabel: ({ focused }) => (
              <CustomText
                variant="body"
                style={{
                  color: focused ? colors.primary : '#414141',
                  fontSize: 14,
                }}
              >
                {i18n.language === 'ar' ? label_ar : label}
              </CustomText>
            ),
          }}
        />
      ))}

      <Drawer.Screen
        name="Language"
        component={Home}
        options={{
          drawerIcon: ({ size }) => (
            <Image
              source={
                i18n.language === 'ar'
                  ? require('../assets/images/jo.png')
                  : require('../assets/images/usa.png')
              }
              style={{ width: 30, height: 24 }}
            />
          ),
          drawerLabel: () => (
            <CustomText
              variant="body"
              style={{
                color: '#414141',
                fontSize: 14,
              }}
            >
              {i18n.language === 'ar' ? 'تغيير اللغة' : 'Change Language'}
            </CustomText>
          ),
        }}
        listeners={{
          focus: async () => {
            const newLang = i18n.language === 'ar' ? 'en' : 'ar';
            await changeLanguage(newLang);
          },
        }}
      />
      <Drawer.Screen
        name="Logout"
        component={Home}
        options={{
          drawerIcon: ({ size }) => (
            <Ionicons name="power-outline" size={size * 1.2} color={'red'} />
          ),
          drawerLabel: () => (
            <CustomText
              variant="body"
              style={{
                color: 'red',
                fontSize: 14,
              }}
            >
              {i18n.language === 'ar' ? 'تسجيل الخروج' : 'Logout'}
            </CustomText>
          ),
        }}
        listeners={{
          focus: async () => {
            Alert.alert('Logout', 'Are you sure you want to logout?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Logout',
                style: 'destructive',
                onPress: async () => {
                  handleLogout();
                },
              },
            ]);
          },
        }}
      />
      <Drawer.Screen
        name="SOS"
        component={Home}
        options={{
          drawerIcon: ({ size }) => (
            <Feather name="alert-triangle" size={size * 1.2} color={'red'} />
          ),
          drawerLabel: () => (
            <CustomText
              variant="body"
              style={{
                color: 'red',
                fontSize: 14,
              }}
            >
              {i18n.language === 'ar' ? 'النجدة' : 'SOS'}
            </CustomText>
          ),
        }}
        listeners={{
          focus: async () => {
            const appUrl = `tel:911`;
            Linking.openURL(appUrl);
          },
        }}
      />
    </Drawer.Navigator>
  );
}

const AppN = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, detachInactiveScreens: true }}
    >
      <Stack.Screen name="MainDrawer" component={MainDrawerNavigator} />
      {[
        { name: 'Searching', component: Searching },
        { name: 'RideTracking', component: RideTracking },
        { name: 'TrackingTrip', component: TrackingTrip },
        { name: 'CancelRide', component: CancelRide },
        { name: 'Payment', component: Payment },
        { name: 'PrivacyPolicy', component: PrivacyPolicy },
        { name: 'ChangePassword', component: ChangePassword },
        { name: 'ChatSupport', component: ChatSupport },
        { name: 'LocationPicker', component: LocationPicker },
      ].map(({ name, component }) => (
        <Stack.Screen key={name} name={name} component={component} />
      ))}
    </Stack.Navigator>
  );
};

export default AppN;
