/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  CustomText,
  CustomButton,
  MainContainer,
  CustomHeader,
} from '../../../components';
import { removeStoreData } from '../../../assets/Storage/storage';
import RNRestart from 'react-native-restart';
import { useAppTranslation } from '../../../context';
import { colors } from '../../../assets/style/colors';
import { GetUser, logout, updateUser, DeleteAccount } from '../../../hook/api';

const MyAccount = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation();
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingPhone, setIsEditingPhone] = useState(false);

  const [tempName, setTempName] = useState(name);
  const [tempPhone, setTempPhone] = useState(phoneNumber);

  const handleEditName = () => {
    setTempName(name);
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (tempName.trim() === '') {
      Alert.alert(
        t('app.myAccount.error'),
        t('app.myAccount.nameCannotBeEmpty'),
      );
      return;
    }
    try {
      const updated = await updateUser(tempName, phoneNumber, null);
      setName(updated?.name ?? tempName);
      setPhoneNumber(updated?.phone ?? phoneNumber);
      setIsEditingName(false);
      Alert.alert(t('app.myAccount.title'), t('app.common.saved'));
    } catch (err) {
      Alert.alert(t('app.myAccount.error'), String(err ?? ''));
    }
  };

  const handleCancelName = () => {
    setIsEditingName(false);
  };

  const handleEditPhone = () => {
    setTempPhone(phoneNumber);
    setIsEditingPhone(true);
  };

  const handleSavePhone = async () => {
    if (tempPhone.trim() === '') {
      Alert.alert(
        t('app.myAccount.error'),
        t('app.myAccount.phoneCannotBeEmpty'),
      );
      return;
    }
    try {
      const updated = await updateUser(name, tempPhone, null);
      setName(updated?.name ?? name);
      setPhoneNumber(updated?.phone ?? tempPhone);
      setIsEditingPhone(false);
      Alert.alert(t('app.myAccount.title'), t('app.common.saved'));
    } catch (err) {
      Alert.alert(t('app.myAccount.error'), String(err ?? ''));
    }
  };

  const handleCancelPhone = () => {
    setIsEditingPhone(false);
  };

  useEffect(() => {
    (async () => {
      try {
        const user = await GetUser();
        if (user) {
          setName(user?.name ?? '');
          setPhoneNumber(user?.phone ?? '');
        }
      } catch (err) {
        // keep defaults on error
      }
    })();
  }, []);

  const AccountField = ({
    label,
    value,
    onPress,
    isEditing,
    tempValue,
    onChangeText,
    onSave,
    onCancel,
    editable = true,
  }) => (
    <View>
      <View style={styles.fieldContainer}>
        <CustomText variant="caption" style={styles.label}>
          {label}
        </CustomText>
        {isEditing ? (
          <TextInput
            style={styles.inputField}
            value={tempValue}
            onChangeText={onChangeText}
            placeholder={label}
            placeholderTextColor="#CCC"
          />
        ) : (
          <TouchableOpacity
            style={styles.valueContainer}
            onPress={onPress}
            activeOpacity={0.7}
          >
            <CustomText variant="body" style={styles.value}>
              {value}
            </CustomText>
            {editable && (
              <Icon
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={20}
                color="#999"
              />
            )}
          </TouchableOpacity>
        )}
      </View>

      {isEditing && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.saveButton]}
            onPress={onSave}
          >
            <CustomText variant="caption" style={styles.actionButtonText}>
              {t('app.myAccount.save')}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={onCancel}
          >
            <CustomText variant="caption" style={styles.cancelButtonText}>
              {t('app.myAccount.cancel')}
            </CustomText>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.divider} />
    </View>
  );

  const handleLogout = async () => {
    try {
      await logout();
      await removeStoreData('is_Auth');
      RNRestart.restart();
    } catch (error) {
      console.log('error :', error);
      await removeStoreData('is_Auth');
      RNRestart.restart();
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await DeleteAccount();
      await removeStoreData('is_Auth');
      RNRestart.restart();
    } catch (error) {
      Alert.alert(t('app.myAccount.error'), String(error ?? ''));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <MainContainer backgroundColor="#FFFFFF">
        <View style={styles.container}>
          <CustomHeader
            navigation={navigation}
            title={t('app.myAccount.title')}
          />

          <ScrollView
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <AccountField
              label={t('app.myAccount.name')}
              value={name}
              onPress={handleEditName}
              isEditing={isEditingName}
              tempValue={tempName}
              onChangeText={setTempName}
              onSave={handleSaveName}
              onCancel={handleCancelName}
            />

            <AccountField
              label={t('app.myAccount.phoneNumber')}
              value={phoneNumber}
              onPress={handleEditPhone}
              isEditing={isEditingPhone}
              tempValue={tempPhone}
              onChangeText={setTempPhone}
              onSave={handleSavePhone}
              onCancel={handleCancelPhone}
            />

            <View style={styles.additionalOptions}>
              <TouchableOpacity
                style={styles.optionItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('ChangePassword')}
              >
                <CustomText variant="body" style={styles.optionLabel}>
                  {t('app.myAccount.password')}
                </CustomText>
                <Icon
                  name={isRTL ? 'chevron-back' : 'chevron-forward'}
                  size={20}
                  color="#999"
                />
              </TouchableOpacity>
              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.optionItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('PrivacyPolicy')}
              >
                <CustomText variant="body" style={styles.optionLabel}>
                  {t('app.myAccount.privacyPolicy')}
                </CustomText>
                <Icon
                  name={isRTL ? 'chevron-back' : 'chevron-forward'}
                  size={20}
                  color="#999"
                />
              </TouchableOpacity>
              <View style={styles.divider} />
            </View>

            <View style={styles.logoutContainer}>
              <CustomButton
                title={t('app.myAccount.logout')}
                onPress={() => {
                  Alert.alert(
                    t('app.myAccount.logout'),
                    t('app.myAccount.logoutConfirm'),
                    [
                      { text: t('app.myAccount.cancel'), style: 'cancel' },
                      {
                        text: t('app.myAccount.logout'),
                        style: 'destructive',
                        onPress: async () => {
                          handleLogout();
                        },
                      },
                    ],
                  );
                }}
                style={styles.logoutButton}
                textStyle={styles.logoutButtonText}
              />

              <CustomButton
                title={t('app.myAccount.deleteAccount')}
                onPress={() => {
                  Alert.alert(
                    t('app.myAccount.deleteAccount'),
                    t('app.myAccount.deleteAccountConfirm'),
                    [
                      { text: t('app.myAccount.cancel'), style: 'cancel' },
                      {
                        text: t('app.myAccount.deleteAccount'),
                        style: 'destructive',
                        onPress: async () => {
                          handleDeleteAccount();
                        },
                      },
                    ],
                  );
                }}
                style={styles.deleteButton}
                textStyle={styles.deleteButtonText}
              />
            </View>
          </ScrollView>
        </View>
      </MainContainer>
    </KeyboardAvoidingView>
  );
};

export default MyAccount;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
  },
  fieldContainer: {
    paddingVertical: 16,
  },
  label: {
    color: '#000',
    marginBottom: 8,
  },
  valueContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  value: {
    color: '#999',
  },
  inputField: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#000',
    backgroundColor: '#F9F9F9',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
    marginBottom: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  cancelButton: {
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  actionButtonText: {
    color: '#FFFFFF',
  },
  cancelButtonText: {
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 0,
  },
  additionalOptions: {
    marginTop: 24,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  optionLabel: {
    color: '#000',
  },
  logoutContainer: {
    marginTop: 40,
    marginBottom: 20,
  },
  logoutButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    paddingVertical: 14,
  },
  logoutButtonText: {
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 12,
  },
  deleteButtonText: {
    color: '#FFFFFF',
  },
});
