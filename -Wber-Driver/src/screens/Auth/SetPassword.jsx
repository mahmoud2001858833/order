import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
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
import { ResetPassword } from '../../hook/api';

export const SetPassword = ({ navigation, route }) => {
  const { t, isRTL } = useAppTranslation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const userData = route?.params?.userData || {};

  const validatePassword = () => {
    const hasNumberOrSpecial =
      /[0-9!@#$%^&*()_+\-=\\[\]{};':"\\|,.<>\\/?]/.test(password);

    if (password.length === 0) {
      Alert.alert('Error', t('auth.setPassword.enterPassword'));
      return false;
    }

    if (password.length < 8) {
      Alert.alert('Error', t('auth.setPassword.passwordTooShort'));
      return false;
    }

    if (!hasNumberOrSpecial) {
      Alert.alert('Error', t('auth.setPassword.passwordRequirementError'));
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', t('auth.setPassword.passwordsDoNotMatch'));
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validatePassword()) {
      return;
    }

    setIsLoading(true);

    try {
      // Handle registration logic here
      console.log('Registering user with password');
      console.log('User data:', userData);
      const response = await ResetPassword(
        userData.phoneNumber,
        password,
        password,
        userData.otp,
      );
      console.log('response', response);
      if (response) {
        Alert.alert(t('auth.setPassword.successTitle'), t('auth.setPassword.accountCreatedSuccess'));
        navigation.navigate('SignIn');
      }
      setIsLoading(false);
    } catch (error) {
      setIsLoading(false);
      Alert.alert(
        t('auth.setPassword.errorTitle'),
        t('auth.setPassword.registrationFailed'),
      );
    }
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  // Check if password meets requirements
  const hasNumberOrSpecial = /[0-9!@#$%^&*()_+\-=\\[\]{};':"\\|,.<>\\/?]/.test(
    password,
  );
  const passwordValid = password.length >= 8 && hasNumberOrSpecial;
  const passwordsMatch =
    password === confirmPassword && confirmPassword.length > 0;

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
          keyboardShouldPersistTaps="handled"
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

          {/* Title and Subtitle */}
          <View style={styles.titleContainer}>
            <CustomText variant="h2" style={styles.title} align="center">
              {t('auth.setPassword.title')}
            </CustomText>
            <CustomText
              size={16}
              color="#999"
              align="center"
              style={styles.subtitle}
            >
              {t('auth.setPassword.subtitle')}
            </CustomText>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            {/* Password Input */}
            <CustomTextInput
              placeholder={t('auth.setPassword.passwordPlaceholder')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={true}
              autoCapitalize="none"
            />

            {/* Confirm Password Input */}
            <CustomTextInput
              placeholder={t('auth.setPassword.confirmPasswordPlaceholder')}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={true}
              autoCapitalize="none"
            />

            {/* Password Requirement */}
            <View style={styles.requirementContainer}>
              <CustomText size={14} color="#999" align="left">
                {t('auth.setPassword.passwordRequirement')}
              </CustomText>
            </View>
          </View>

          {/* Register Button */}
          <View style={styles.buttonContainer}>
            <CustomButton
              title={t('auth.setPassword.continue')}
              onPress={handleRegister}
              variant="primary"
              style={styles.continueButton}
              loading={isLoading}
              disabled={!passwordValid || !passwordsMatch}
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
  formContainer: {
    marginBottom: 20,
  },
  input: {
    marginBottom: 15,
  },
  requirementContainer: {
    paddingHorizontal: 15,
    marginTop: -5,
    marginBottom: 20,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 30,
  },
  continueButton: {
    borderRadius: 12,
    paddingVertical: 18,
  },
});
