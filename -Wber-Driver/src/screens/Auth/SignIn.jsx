/* eslint-disable no-alert */
//C:\reactNative\Taxi_JO\src\screens\Auth\SignIn.jsx
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import {
  CustomButton,
  CustomText,
  CustomTextInput,
  MainContainer,
} from '../../components';
import { storeJsonData } from '../../assets/Storage/storage';
import { useAppTranslation } from '../../context/useTranslation';
import { Loginuser } from '../../hook/api';

export const SignIn = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [PhoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+962');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!PhoneNumber.trim() || !password.trim()) {
      alert(t('auth.signIn.fillAllFields'));
      return;
    }

    setLoading(true);

    const phoneNumber = countryCode + PhoneNumber;
    try {
      const response = await Loginuser(phoneNumber, password);
      if (response) {
        await storeJsonData('is_Auth', true);
        await storeJsonData('profile', response.user);
        navigation.navigate('AppN');
      }
    } catch (error) {
      console.log('error ====1============', error);

      // Check driver error safely
      if (error.errors?.driver?.[0]?.includes('Driver profile not found')) {
        Alert.alert(t('error'), t('auth.signIn.driver_error'));
        navigation.navigate('UploadDocuments');
      }
      // Check password error
      else if (error.errors?.password?.[0]) {
        Alert.alert(t('error'), t('auth.signIn.password_error'));
      }
      // Check phone error
      else if (error.errors?.phone?.[0]) {
        Alert.alert(t('error'), t('auth.signIn.phone_error'));
      } else if (error.errors?.otp?.[0]) {
        Alert.alert(t('error'), t('auth.signIn.verify_error'));
        navigation.navigate('VerificationScreen', {
          page: 'signup',
          phoneNumber: phoneNumber,
        });
      }
      // Check token error
      else if (
        error.errors?.error?.includes('Token already exists for another user')
      ) {
        Alert.alert(t('error'), t('token_error'));
      } else if (error.message?.includes('Validation failed')) {
        Alert.alert(t('error'), t('auth.signIn.validationFailed'));
      } else {
        Alert.alert(t('error'), t('something_went_wrong'));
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
        {/* Title */}
        <View style={styles.titleContainer}>
          <CustomText variant="h2" style={styles.title} align="left">
            {t('auth.signIn.title')}
          </CustomText>
        </View>

        {/* Input Fields */}
        <View style={styles.inputContainer}>
          <CustomTextInput
            placeholder={t('auth.signIn.emailOrPhonePlaceholder')}
            value={PhoneNumber}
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
            <CustomText style={styles.forgotPasswordText}>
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
          <CustomText style={styles.signUpText} align="center">
            {t('auth.signIn.dontHaveAccount')}{' '}
            <CustomText style={styles.signUpLink} onPress={handleSignUp}>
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
    paddingTop: 50,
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
    fontSize: 28,
    fontWeight: '600',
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
    fontSize: 14,
    fontWeight: '500',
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
    fontSize: 16,
    color: '#666',
  },
  signUpLink: {
    color: '#4A9EFF',
    fontWeight: '600',
    fontSize: 16,
  },
});
