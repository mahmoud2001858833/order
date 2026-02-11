/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React from 'react';

import Ionicons from 'react-native-vector-icons/Ionicons';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { I18nManager, Text, View } from 'react-native';
import { Home, Notification, Profile, History, ActiveTrip, TripDetails, ChangeLanguage, ChangePassword, PersonalInformation, PrivacyPolicy, ContactUs, MainPage, ChatSupport, Subscribe } from '../screens/App';
import { colors } from '../assets/style/colors';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          height: 70,
          backgroundColor: '#fff',
          width: '100%',
          flexDirection: 'row',
          justifyContent: 'space-around',
          borderRadius: 30,
          elevation: 20,
          paddingTop: 10,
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
          name: 'Notification',
          component: Notification,
          icon: 'notifications',
          label: 'Notification',
          label_ar: 'الإشعارات',
        },
        {
          name: 'History',
          component: History,
          ficon: 'history',
          label: 'History',
          label_ar: 'السجل',
        },
        {
          name: 'Profile',
          component: Profile,
          icon: 'person',
          label: 'Profile',
          label_ar: 'الملف الشخصي',
        },
      ].map(({ name, component, icon, ficon, label, label_ar }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            tabBarIcon: ({ size, focused }) => (
              <>
                <View
                  style={{ alignItems: 'center', justifyContent: 'center' }}
                >
                  {icon ? (
                    <Ionicons
                      name={focused ? icon : `${icon}-outline`}
                      size={size * 1.1}
                      color={focused ? colors.primary : '#414141'}
                    />
                  ) : (
                    <Icon
                      name={ficon}
                      size={size * 1.1}
                      color={focused ? colors.primary : '#414141'}
                    />
                  )}
                </View>
              </>
            ),
            tabBarLabel: ({ focused }) => (
              <Text
                style={{
                  color: focused ? colors.primary : '#414141',
                  fontSize: 10,
                }}
              >
                {I18nManager.isRTL ? label_ar : label}
              </Text>
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

const AppN = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTab" component={MainTabNavigator} />
      {[
        { name: 'ChangeLanguage', component: ChangeLanguage },
        { name: 'ChangePassword', component: ChangePassword },
        { name: 'PersonalInformation', component: PersonalInformation },
        { name: 'PrivacyPolicy', component: PrivacyPolicy },
        { name: 'ContactUs', component: ContactUs },
        { name: 'Subscribe', component: Subscribe },
        { name: 'ActiveTrip', component: ActiveTrip },
        { name: 'TripDetails', component: TripDetails },
        { name: 'MainPage', component: MainPage },
        { name: 'ChatSupport', component: ChatSupport },
      ].map(({ name, component }) => (
        <Stack.Screen key={name} name={name} component={component} />
      ))}
    </Stack.Navigator>
  );
};

export default AppN;
