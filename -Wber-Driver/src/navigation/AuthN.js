import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

import {
  ForgetPass,
  SetPassword,
  SignIn,
  SignUp,
  UploadDocuments,
  Verification,
} from '../screens/Auth';

const Stack = createStackNavigator();

const AuthN = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName="SignIn"
    >
      <Stack.Screen name="SignIn" component={SignIn} />
      <Stack.Screen name="Signup" component={SignUp} />
      <Stack.Screen name="ForgetPass" component={ForgetPass} />
      <Stack.Screen name="SetPassword" component={SetPassword} />
      <Stack.Screen name="Verification" component={Verification} />
      <Stack.Screen name="UploadDocuments" component={UploadDocuments} />
    </Stack.Navigator>
  );
};
export default AuthN;
