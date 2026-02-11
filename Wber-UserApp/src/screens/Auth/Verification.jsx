/* eslint-disable no-alert */
import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { OtpInput } from 'react-native-otp-entry';
import { CustomButton, CustomText, MainContainer } from '../../components';
import { storeJsonData } from '../../assets/Storage/storage';
import { useAppTranslation } from '../../context/useTranslation';
import { colors } from '../../assets/style/colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { ResendOTP, verifyOTP } from '../../hook/api';
import { CommonActions } from '@react-navigation/native';

export const Verification = ({ navigation, route }) => {
  const { t, isRTL } = useAppTranslation();
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const otpRef = useRef(null);

  // Get phone number from navigation params if passed
  const phoneNumber = route?.params?.phoneNumber || '';
  const page = route?.params?.page || '';

  const handleVerify = async () => {
    if (otp.length !== 6) {
      alert(t('auth.verification.enterCompleteOTP'));
      return;
    }

    setIsLoading(true);

    try {
      // Handle OTP verification logic here
      console.log('Verifying OTP:', otp);
      console.log('Phone Number:', phoneNumber);

      const response = await verifyOTP(phoneNumber, otp);
      console.log('response :', response);
      if (page === 'forget') {
        navigation.navigate('SetPassword', { phoneNumber: phoneNumber });
      } else {
        await storeJsonData('is_Auth', true);
        await storeJsonData('user', response.user);
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'AppN' }],
          }),
        );
      }
    } catch (error) {
      setIsLoading(false);
      alert(t('auth.verification.verificationFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    // Handle resend OTP logic here
    console.log('Resending OTP to:', phoneNumber);
    setOtp('');
    if (otpRef.current) {
      otpRef.current.clear();
    }
    try {
      const response = await ResendOTP(phoneNumber);
      console.log('response :', response);
      alert(t('auth.verification.otpResent'));
    } catch (error) {
      console.log('error :', error);
      alert(t('auth.verification.otpResendFailed'));
    }
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  return (
    <MainContainer backgroundColor="#FFF">
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBackPress}
              style={styles.backButton}
            >
              <Icon
                name={isRTL ? 'chevron-forward' : 'chevron-back'}
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.titleContainer}>
            <CustomText variant="h2" style={styles.title} align="center">
              {t('auth.verification.title')}
            </CustomText>
            <CustomText
              size={16}
              color="#999"
              align="center"
              style={styles.subtitle}
            >
              {t('auth.verification.subtitle')}
            </CustomText>
          </View>

          <View style={styles.otpContainer}>
            <OtpInput
              ref={otpRef}
              numberOfDigits={6}
              focusColor={colors.primary}
              focusStickBlinkingDuration={500}
              onTextChange={text => setOtp(text)}
              onFilled={text => setOtp(text)}
              theme={{
                containerStyle: styles.otpInputContainer,
                pinCodeContainerStyle: styles.pinCodeContainer,
                pinCodeTextStyle: styles.pinCodeText,
                focusStickStyle: styles.focusStick,
                focusedPinCodeContainerStyle: styles.focusedPinCodeContainer,
              }}
            />
          </View>

          <View style={styles.resendContainer}>
            <CustomText size={14} color="#666" align="center">
              {t('auth.verification.didntReceiveCode')}{' '}
            </CustomText>
            <TouchableOpacity onPress={handleResendCode}>
              <CustomText size={14} color={colors.primary} align="center">
                {t('auth.verification.resendAgain')}
              </CustomText>
            </TouchableOpacity>
          </View>

          <View style={styles.buttonContainer}>
            <CustomButton
              title={t('auth.verification.verifyButton')}
              onPress={handleVerify}
              variant="primary"
              loading={isLoading}
              style={styles.verifyButton}
              disabled={otp.length !== 6}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  titleContainer: {
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    marginBottom: 10,
  },
  subtitle: {
    marginTop: 5,
  },
  otpContainer: {
    marginBottom: 25,
    alignItems: 'center',
  },
  otpInputContainer: {
    width: '100%',
    justifyContent: 'center',
    gap: 5,
  },
  pinCodeContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFF',
  },
  focusedPinCodeContainer: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  pinCodeText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
  },
  focusStick: {
    backgroundColor: colors.primary,
    height: 2,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  buttonContainer: {
    marginTop: 'auto',
    marginBottom: 30,
  },
  verifyButton: {
    borderRadius: 12,
    paddingVertical: 18,
  },
});
