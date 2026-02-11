/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  MainContainer,
  CustomButton,
  CustomText,
  CustomTextInput,
  CustomHeader,
} from '../../../components';
import { useAppTranslation } from '../../../context';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { colors } from '../../../assets/style/colors';
import { changePassword } from '../../../hook/api';

const ChangePassword = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState('');

  const handleGoBack = () => {
    navigation.goBack();
  };

  const validatePasswordStrength = password => {
    if (password.length === 0) {
      setPasswordStrength('');
      return;
    }

    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*]/.test(password)) strength++;

    if (strength === 1) setPasswordStrength('weak');
    else if (strength === 2) setPasswordStrength('fair');
    else if (strength === 3) setPasswordStrength('good');
    else if (strength === 4) setPasswordStrength('strong');
  };

  const handleNewPasswordChange = text => {
    setNewPassword(text);
    validatePasswordStrength(text);
  };

  const validateForm = () => {
    if (currentPassword.trim() === '') {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.enterCurrentPassword'),
      );
      return false;
    }

    if (newPassword.trim() === '') {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.enterNewPassword'),
      );
      return false;
    }

    if (newPassword.length < 8) {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.passwordTooShort'),
      );
      return false;
    }

    if (newPassword === currentPassword) {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.passwordMustBeDifferent'),
      );
      return false;
    }

    if (confirmPassword.trim() === '') {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.confirmNewPassword'),
      );
      return false;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.passwordsDoNotMatchError'),
      );
      return false;
    }

    return true;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await changePassword(
        currentPassword,
        newPassword,
        confirmPassword,
      );
      console.log('ChangePassword response:', response);
      Alert.alert(
        t('settings.changePassword.successTitle'),
        t('settings.changePassword.passwordChangedSuccess'),
      );
      navigation.goBack();
    } catch (error) {
      console.log('ChangePassword error:', error);
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        error?.message ||
          error?.errors?.[0] ||
          t('settings.changePassword.changePasswordError'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStrengthColor = () => {
    switch (passwordStrength) {
      case 'weak':
        return '#FF6B6B';
      case 'fair':
        return '#FFA500';
      case 'good':
        return '#FFD700';
      case 'strong':
        return '#4CAF50';
      default:
        return '#CCC';
    }
  };

  const getStrengthLabel = () => {
    if (!passwordStrength) return '';
    return passwordStrength.charAt(0).toUpperCase() + passwordStrength.slice(1);
  };

  const PasswordRequirement = ({ met, text }) => (
    <View style={styles.requirementItem}>
      <Icon
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={16}
        color={met ? '#4CAF50' : '#CCC'}
      />
      <CustomText
        variant="small"
        style={[styles.requirementText, { color: met ? '#4CAF50' : '#999' }]}
      >
        {text}
      </CustomText>
    </View>
  );

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        <CustomHeader
          title={t('settings.changePassword.title')}
          showBackButton
          onBackPress={handleGoBack}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.descriptionBox}>
            <CustomText variant="body" style={styles.descriptionText}>
              {t('settings.changePassword.description')}
            </CustomText>
          </View>

          <View style={styles.fieldContainer}>
            <CustomText variant="label" style={styles.fieldLabel}>
              {t('settings.changePassword.currentPassword')}
            </CustomText>
            <CustomTextInput
              placeholder={t(
                'settings.changePassword.currentPasswordPlaceholder',
              )}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry={true}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.fieldContainer}>
            <CustomText variant="label" style={styles.fieldLabel}>
              {t('settings.changePassword.newPassword')}
            </CustomText>
            <CustomTextInput
              placeholder={t('settings.changePassword.newPasswordPlaceholder')}
              value={newPassword}
              onChangeText={handleNewPasswordChange}
              secureTextEntry={true}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {newPassword.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthBar}>
                <View
                  style={[
                    styles.strengthFill,
                    {
                      width:
                        passwordStrength === 'weak'
                          ? '25%'
                          : passwordStrength === 'fair'
                          ? '50%'
                          : passwordStrength === 'good'
                          ? '75%'
                          : '100%',
                      backgroundColor: getStrengthColor(),
                    },
                  ]}
                />
              </View>
              <CustomText
                variant="small"
                style={[styles.strengthText, { color: getStrengthColor() }]}
              >
                {t('settings.changePassword.strength')} {getStrengthLabel()}
              </CustomText>
            </View>
          )}

          <View style={styles.requirementsContainer}>
            <CustomText variant="h6" style={styles.requirementsTitle}>
              {t('settings.changePassword.passwordRequirements')}
            </CustomText>
            <PasswordRequirement
              met={newPassword.length >= 8}
              text={t('settings.changePassword.atLeast8Chars')}
            />
            <PasswordRequirement
              met={/[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword)}
              text={t('settings.changePassword.mixCase')}
            />
            <PasswordRequirement
              met={/\d/.test(newPassword)}
              text={t('settings.changePassword.atLeastOneNumber')}
            />
            <PasswordRequirement
              met={/[!@#$%^&*]/.test(newPassword)}
              text={t('settings.changePassword.atLeastOneSpecial')}
            />
          </View>

          <View style={styles.fieldContainer}>
            <CustomText variant="label" style={styles.fieldLabel}>
              {t('settings.changePassword.confirmPassword')}
            </CustomText>
            <CustomTextInput
              placeholder={t(
                'settings.changePassword.confirmPasswordPlaceholder',
              )}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={true}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {newPassword.length > 0 && confirmPassword.length > 0 && (
            <View
              style={[
                styles.matchIndicator,
                {
                  backgroundColor:
                    newPassword === confirmPassword ? '#E8F5E9' : '#FFEBEE',
                },
              ]}
            >
              <Icon
                name={
                  newPassword === confirmPassword
                    ? 'checkmark-circle'
                    : 'close-circle'
                }
                size={18}
                color={newPassword === confirmPassword ? '#4CAF50' : '#FF6B6B'}
              />
              <CustomText
                variant="small"
                style={[
                  styles.matchText,
                  {
                    color:
                      newPassword === confirmPassword ? '#4CAF50' : '#FF6B6B',
                  },
                ]}
              >
                {newPassword === confirmPassword
                  ? t('settings.changePassword.passwordsMatch')
                  : t('settings.changePassword.passwordsDoNotMatch')}
              </CustomText>
            </View>
          )}

          <CustomButton
            title={
              isSubmitting
                ? t('settings.changePassword.updating')
                : t('settings.changePassword.updatePassword')
            }
            onPress={handleChangePassword}
            loading={isSubmitting}
            disabled={isSubmitting}
            style={styles.updateButton}
            textStyle={styles.updateButtonText}
          />

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleGoBack}
            activeOpacity={0.7}
          >
            <CustomText variant="body" style={styles.cancelButtonText}>
              {t('settings.changePassword.cancel')}
            </CustomText>
          </TouchableOpacity>
        </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </MainContainer>
  );
};

export default ChangePassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    paddingVertical: scale(16),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: scale(1),
    borderBottomColor: '#F0F0F0',
    paddingTop: scale(20),
  },
  backButton: {
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: scale(20),
    backgroundColor: '#F5F5F5',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
  },
  headerSpacer: {
    width: scale(40),
  },
  scrollContent: {
    paddingHorizontal: scale(20),
    paddingTop: scale(20),
    paddingBottom: scale(32),
  },
  descriptionBox: {
    backgroundColor: colors.secondary,
    borderRadius: scale(12),
    padding: scale(16),
    marginBottom: scale(24),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
  },
  descriptionText: {
    color: colors.primary,
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    lineHeight: scale(20),
  },
  fieldContainer: {
    marginBottom: scale(20),
  },
  fieldLabel: {
    color: '#333333',
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    marginBottom: scale(8),
  },
  strengthContainer: {
    marginBottom: scale(20),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    padding: scale(16),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
  },
  strengthBar: {
    height: scale(8),
    backgroundColor: '#E0E0E0',
    borderRadius: scale(4),
    overflow: 'hidden',
    marginBottom: scale(8),
  },
  strengthFill: {
    height: '100%',
    borderRadius: scale(4),
  },
  strengthText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-SemiBold',
  },
  requirementsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    padding: scale(16),
    marginBottom: scale(20),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
  },
  requirementsTitle: {
    color: '#1A1A1A',
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Bold',
    marginBottom: scale(12),
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(8),
    gap: scale(8),
  },
  requirementText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: scale(12),
    padding: scale(14),
    marginBottom: scale(20),
    gap: scale(8),
    borderWidth: scale(1),
  },
  matchText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-SemiBold',
  },
  updateButton: {
    borderRadius: scale(12),
    paddingVertical: scale(16),
    marginBottom: scale(12),
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  updateButtonText: {
    color: '#FFFFFF',
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
  },
  cancelButton: {
    paddingVertical: scale(14),
    borderRadius: scale(12),
    borderWidth: scale(1),
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#666666',
  },
});
