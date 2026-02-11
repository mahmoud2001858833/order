/* eslint-disable no-alert */
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import {
  CustomButton,
  CustomText,
  CustomTextInput,
  MainContainer,
} from '../../components';
import { useAppTranslation } from '../../context/useTranslation';
import { CommonActions } from '@react-navigation/native';
import { Loginuser } from '../../hook/api';

export const SignIn = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [countryCode, setCountryCode] = useState('+962');

  const handleSignIn = async () => {
    if (!phoneNumber.trim() || !password.trim()) {
      alert(t('auth.signIn.fillAllFields'));
      return;
    }

    const phone = countryCode + phoneNumber;
    setLoading(true);
    try {
      const response = await Loginuser(phone, password);
      console.log('response :', response);
      navigation.dispatch(
        CommonActions.navigate({
          name: 'Verification',
          params: { page: 'sign', phoneNumber: phone },
        }),
      );
    } catch (error) {
      console.log('error', error);
      if (error?.password) {
        Alert.alert(t('errors.error'), t('errors.invalidPassword'));
      } else if (error?.phone) {
        Alert.alert(t('errors.error'), t('errors.invalidPhoneNumber'));
      } else if (
        error?.error.includes('Token already exists for another user')
      ) {
        Alert.alert(t('errors.error'), t('errors.token_error'));
      } else {
        Alert.alert(t('errors.error'), t('errors.somethingWentWrong'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    console.log('Forgot password pressed');
    navigation.navigate('ForgetPass');
  };

  const handleSignUp = () => {
    console.log('Sign up pressed');
    navigation.navigate('Signup');
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <View style={styles.titleContainer}>
          <CustomText variant="h2" style={styles.title} align="left">
            {t('auth.signIn.title')}
          </CustomText>
        </View>

        <View style={styles.inputContainer}>
          <CustomTextInput
            placeholder={t('auth.signUp.phonePlaceholder')}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
            showCountryPicker={true}
            countryCode={countryCode}
            onCountryCodeChange={setCountryCode}
          />

          <CustomTextInput
            placeholder={t('auth.signIn.passwordPlaceholder')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
          />

          {/* Forget Password Link */}
          <TouchableOpacity
            onPress={handleForgotPassword}
            style={styles.forgotPasswordContainer}
            activeOpacity={0.7}
          >
            <CustomText variant="caption" style={styles.forgotPasswordText}>
              {t('auth.signIn.forgotPassword')}
            </CustomText>
          </TouchableOpacity>
        </View>

        {/* Sign In Button */}
        <View style={styles.buttonContainer}>
          <CustomButton
            title={t('auth.signIn.signInButton')}
            onPress={handleSignIn}
            loading={loading}
            variant="primary"
            style={styles.button}
          />
        </View>

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Sign Up Link */}
        <View style={styles.signUpContainer}>
          <CustomText variant="body" style={styles.signUpText} align="center">
            {t('auth.signIn.dontHaveAccount')}{' '}
            <CustomText
              variant="body"
              style={styles.signUpLink}
              onPress={handleSignUp}
            >
              {t('auth.signIn.signUpLink')}
            </CustomText>
          </CustomText>
        </View>
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  titleContainer: {
    marginBottom: 30,
    marginTop: 50,
  },
  title: {
    color: '#000',
    lineHeight: 36,
  },
  inputContainer: {
    marginTop: 10,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: 5,
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: '#FF6B6B',
  },
  buttonContainer: {
    marginTop: 10,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 18,
  },
  spacer: {
    flex: 1,
  },
  signUpContainer: {
    paddingBottom: 30,
    alignItems: 'center',
  },
  signUpText: {
    color: '#666',
  },
  signUpLink: {
    color: '#4A9EFF',
  },
});
