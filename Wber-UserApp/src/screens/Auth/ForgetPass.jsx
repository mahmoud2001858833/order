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
  CustomHeader,
} from '../../components';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAppTranslation } from '../../context/useTranslation';
import { colors } from '../../assets/style/colors';
import { ForgetPassword } from '../../hook/api';

export const ForgetPass = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation();
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+962');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    setLoading(true);
    const phoneNumber = countryCode + phone;
    if (!phoneNumber.trim()) {
      alert(t('auth.forgotPassword.enterEmailOrPhone'));
      setLoading(false);
      return;
    }
    try {
    const response = await ForgetPassword(phoneNumber);
      console.log('response :', response);
      navigation.navigate('Verification',{page: 'forget', phoneNumber: phoneNumber});
    } catch (error) {
      console.log('error :', error);
      alert(t('errors.somethingWentWrong'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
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
            value={phone}
            onChangeText={setPhone}
            showCountryPicker={true}
            countryCode={countryCode}
            onCountryCodeChange={setCountryCode}
            keyboardType="email-address"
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
    color: '#000',
    lineHeight: 36,
  },
  inputContainer: {
    marginTop: 10,
  },
  input: {
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    elevation: 0,
    shadowOpacity: 0,
  },
  inputText: {
    textAlign: 'left',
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