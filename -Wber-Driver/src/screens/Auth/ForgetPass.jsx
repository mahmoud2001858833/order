/* eslint-disable no-alert */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  CustomButton,
  CustomText,
  CustomTextInput,
  MainContainer,
} from '../../components';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAppTranslation } from '../../context/useTranslation';
import { colors } from '../../assets/style/colors';
import { ForgetPassword } from '../../hook/api';

export const ForgetPass = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation(); 
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+962');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (!emailOrPhone.trim()) {
      alert(t('auth.forgotPassword.enterEmailOrPhone'));
      return;
    }

    setLoading(true);
    const phoneNumber = countryCode + emailOrPhone;
    try {
      const response = await ForgetPassword(phoneNumber);
      console.log('response', response);
      navigation.navigate('Verification',{page: 'forget', phoneNumber: phoneNumber});
    } catch (error) {
      console.log('error', error);
      alert(t('error') + ' ' + t('invalidEmailOrPhone'));
    } finally {
      setLoading(false);
    }
    
  };

  const handleGoBack = () => {
    if (navigation) {
      navigation.goBack();
    }
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleGoBack}
            activeOpacity={0.7}
          >
            <Icon name={isRTL ? 'chevron-forward' : 'chevron-back'} size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.titleContainer}>
          <CustomText 
            variant="h2" 
            style={styles.title}
            align="center"
          >
            {t('auth.forgotPassword.title')}
          </CustomText>
        </View>

        <View style={styles.inputContainer}>
          <CustomTextInput
            placeholder={t('auth.forgotPassword.emailOrPhonePlaceholder')}
            value={emailOrPhone}
            onChangeText={setEmailOrPhone}
            keyboardType="phone-pad"
            showCountryPicker={true}
            countryCode={countryCode}
            onCountryCodeChange={setCountryCode}
          />
        </View>

        <View style={styles.spacer} />

        <View style={styles.buttonContainer}>
          <CustomButton
            title={t('auth.forgotPassword.sendOTPButton')}
            onPress={handleSendOTP}
            loading={loading}
            variant="primary"
            style={styles.button}
          />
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
  spacer: {
    flex: 1,
  },
  buttonContainer: {
    paddingBottom: 30,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 18,
  },
});