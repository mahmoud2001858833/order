/* eslint-disable no-alert */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import {
  CustomButton,
  CustomText,
  CustomTextInput,
  MainContainer,
} from '../../components';
import { useAppTranslation } from '../../context/useTranslation';
import { colors } from '../../assets/style/colors';
import { CommonActions } from '@react-navigation/native';
import { Signup } from '../../hook/api';

export const SignUp = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [countryCode, setCountryCode] = useState('+962');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUp = async () => {
    // Validate inputs
    if (!fullName.trim()) {
      alert(t('auth.signUp.enterFullName'));
      return;
    }
    if (!phoneNumber.trim()) {
      alert(t('auth.signUp.enterPhoneNumber'));
      return;
    }
    if (!agreeToTerms) {
      alert(t('auth.signUp.agreeToTerms'));
      return;
    }
    const hasNumberOrSpecial =
      /[0-9!@#$%^&*()_+\-=\\[\]{};':"\\|,.<>\\/?]/.test(password);

    if (password.length === 0) {
      alert(t('auth.signUp.enterPassword'));
      return false;
    }

    if (password.length < 8) {
      alert(t('auth.signUp.passwordTooShort'));
      return false;
    }

    if (!hasNumberOrSpecial) {
      alert(t('auth.signUp.passwordRequirementError'));
      return false;
    }

    if (password !== confirmPassword) {
      alert(t('auth.signUp.passwordsDoNotMatch'));
      return false;
    }

    console.log({
      fullName,
      phoneNumber: countryCode + phoneNumber,
    });

    const phone = countryCode + phoneNumber;

    try {
      setIsLoading(true);
      const response = await Signup(fullName, phone, password, confirmPassword);
      console.log('response', response);
      navigation.dispatch(
        CommonActions.navigate({
          name: 'Verification',
          params: { page: 'sign', phoneNumber: phone },
        }),
      );
    } catch (error) {
      console.log('error :', error);
      if (
        error?.errors?.phone &&
        String(error?.errors?.phone[0] || '').includes(
          'Phone number must be unique',
        )
      ) {
        Alert.alert(t('errors.error'), t('errors.phoneAlreadyExists'));
      } else if (
        error?.error.includes('Token already exists for another user')
      ) {
        Alert.alert(t('errors.error'), t('errors.token_error'));
      } else {
        Alert.alert(t('errors.error'), t('errors.somethingWentWrong'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = () => {
    navigation.navigate('SignIn');
  };

  const openURL = () => {
    const url = 'https://wober.dev1.prodevr.com/privacy-policy';
    Linking.openURL(url);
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
          <View style={styles.titleContainer}>
            <CustomText variant="h1" style={styles.title}>
              {t('auth.signUp.title')}
            </CustomText>
          </View>

          <View style={styles.formContainer}>
            <CustomTextInput
              placeholder={t('auth.signUp.fullNamePlaceholder')}
              value={fullName}
              onChangeText={setFullName}
              keyboardType="default"
            />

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
              placeholder={t('auth.signUp.passwordPlaceholder')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={true}
              autoCapitalize="none"
            />

            <CustomTextInput
              placeholder={t('auth.signUp.confirmPasswordPlaceholder')}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={true}
              autoCapitalize="none"
            />

            <View style={styles.requirementContainer}>
              <CustomText variant="caption" color="#999" align="left">
                {t('auth.signUp.passwordRequirement')}
              </CustomText>
            </View>

            <View style={styles.termsContainer}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => setAgreeToTerms(!agreeToTerms)}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    agreeToTerms && styles.checkboxChecked,
                  ]}
                >
                  {agreeToTerms && (
                    <CustomText variant="caption" color="#FFF">
                      ✓
                    </CustomText>
                  )}
                </View>
              </TouchableOpacity>

              <View style={styles.termsTextContainer}>
                <CustomText variant="caption" color="#666" align="left">
                  {t('auth.signUp.termsText')}{' '}
                </CustomText>
                {/* <TouchableOpacity>
                  <CustomText
                    variant="caption"
                    color={colors.primary}
                    align="left"
                  >
                    {t('auth.signUp.termsOfService')}
                  </CustomText>
                </TouchableOpacity>
                <CustomText variant="caption" color="#666" align="left">
                  {' '}
                  {t('auth.signUp.and')}{' '}
                </CustomText> */}
                <TouchableOpacity onPress={openURL}>
                  <CustomText
                    variant="caption"
                    color={'#4A90E2'}
                    align="left"
                    style={{
                      borderBottomWidth: 1,
                      borderBottomColor: '#4A90E2',
                    }}
                  >
                    {t('auth.signUp.privacyPolicy')}
                  </CustomText>
                </TouchableOpacity>
                <CustomText variant="caption" color="#666" align="left">
                  .
                </CustomText>
              </View>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <CustomButton
              title={t('auth.signUp.signUpButton')}
              onPress={handleSignUp}
              variant="primary"
              style={styles.button}
            />
          </View>

          <View style={styles.signInContainer}>
            <CustomText variant="body" color="#666" align="center">
              {t('auth.signUp.alreadyHaveAccount')}{' '}
            </CustomText>
            <TouchableOpacity onPress={handleSignIn}>
              <CustomText variant="body" color="#4A90E2" align="center">
                {t('auth.signUp.signInLink')}
              </CustomText>
            </TouchableOpacity>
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
    marginBottom: 30,
    marginTop: 50,
  },
  title: {
    textAlign: 'left',
  },
  formContainer: {
    marginBottom: 20,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 5,
    marginBottom: 15,
  },
  checkbox: {
    marginRight: 10,
    marginTop: 2,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
  },
  checkboxChecked: {
    backgroundColor: '#4CAF50',
  },
  termsTextContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 30,
  },
  signUpButton: {
    borderRadius: 12,
    paddingVertical: 18,
  },
  signInContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  requirementContainer: {
    paddingHorizontal: 15,
    marginTop: -5,
    marginBottom: 20,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 18,
  },
});
