/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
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
import { updatePassword } from '../../../hook/api';

const ChangePassword = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState('');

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

  const validateForm = async () => {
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

    try {
      const response = await updatePassword(
        currentPassword,
        newPassword,
        confirmPassword,
      );
      Alert.alert(
        t('settings.changePassword.successTitle'),
        t('settings.changePassword.passwordChangedSuccess'),
      );
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        t('settings.changePassword.errorTitle'),
        t('settings.changePassword.passwordChangeFailed'),
      );
      return false;
    }
  };

  const handleChangePassword = () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        t('settings.changePassword.successTitle'),
        t('settings.changePassword.passwordChangedSuccess'),
        [
          {
            text: t('settings.changePassword.okButton'),
            onPress: () => {
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              setPasswordStrength('');
              navigation.goBack();
            },
          },
        ],
      );
    }, 1500);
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
    const strengthLabels = {
      weak: t('settings.changePassword.strengthLevels.weak'),
      fair: t('settings.changePassword.strengthLevels.fair'),
      good: t('settings.changePassword.strengthLevels.good'),
      strong: t('settings.changePassword.strengthLevels.strong'),
    };
    return strengthLabels[passwordStrength] || '';
  };

  const PasswordRequirement = ({ met, text }) => (
    <View style={styles.requirementItem}>
      <Icon
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={16}
        color={met ? '#4CAF50' : '#CCC'}
      />
      <CustomText
        style={[styles.requirementText, { color: met ? '#4CAF50' : '#999' }]}
      >
        {text}
      </CustomText>
    </View>
  );

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <CustomHeader
          navigation={navigation}
          title={t('settings.changePassword.title')}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.descriptionBox}>
            <CustomText style={styles.descriptionText}>
              {t('settings.changePassword.description')}
            </CustomText>
          </View>

          <View style={styles.fieldContainer}>
            <CustomText style={styles.fieldLabel}>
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
            <CustomText style={styles.fieldLabel}>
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
                style={[styles.strengthText, { color: getStrengthColor() }]}
              >
                {t('settings.changePassword.strength')} {getStrengthLabel()}
              </CustomText>
            </View>
          )}

          <View style={styles.requirementsContainer}>
            <CustomText style={styles.requirementsTitle}>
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
            <CustomText style={styles.fieldLabel}>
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
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <CustomText style={styles.cancelButtonText}>
              {t('settings.changePassword.cancel')}
            </CustomText>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </MainContainer>
  );
};

export default ChangePassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  descriptionBox: {
    backgroundColor: '#E3F2FD',
    borderRadius: 10,
    padding: 12,
    marginBottom: 24,
  },
  descriptionText: {
    fontSize: 13,
    color: '#1976D2',
    lineHeight: 18,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  strengthContainer: {
    marginBottom: 20,
  },
  strengthBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  strengthFill: {
    height: '100%',
    borderRadius: 3,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  requirementsContainer: {
    backgroundColor: '#F8F8F8',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  requirementsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 10,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  requirementText: {
    fontSize: 12,
    fontWeight: '500',
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    gap: 8,
  },
  matchText: {
    fontSize: 13,
    fontWeight: '600',
  },
  updateButton: {
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  updateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});
