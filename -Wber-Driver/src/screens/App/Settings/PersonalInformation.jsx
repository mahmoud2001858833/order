import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  MainContainer,
  CustomText,
  CustomTextInput,
  CustomButton,
  CustomHeader,
  CustomLoading,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAppTranslation } from '../../../context/useTranslation';
import { GetDriverProfile, UpdateProfile } from '../../../hook/api';

const PersonalInformation = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialFormData, setInitialFormData] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  });

  const fetchDriverProfile = useCallback(async () => {
    setLoading(true);
    try {
      const response = await GetDriverProfile();
      const user = response;
      console.log('GetDriverProfile user:', user?.name);

      // Map API response to form data

      const mappedData = {
        name: user?.name || '',
        phone: user?.phone || '',
      };

      setFormData(mappedData);
      setInitialFormData(mappedData);
    } catch (error) {
      console.log('GetDriverProfile error:', error);
      Alert.alert(
        t('common.error'),
        error?.message || t('settings.personalInformation.fetchError'),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchDriverProfile();
  }, [fetchDriverProfile]);

  const handleBack = () => {
    navigation.goBack();
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.phone) {
      Alert.alert(
        t('common.error'),
        t('settings.personalInformation.fillAllFields'),
      );
      return;
    }

    setLoading(true);
    try {
      // Map form data to API format
      const updateData = {
        name: formData.name,
        phone: formData.phone,
      };

      // Remove null/empty values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === null || updateData[key] === '') {
          delete updateData[key];
        }
      });

      const response = await UpdateProfile(updateData);
      console.log('UpdateProfile response:', response);

      setInitialFormData({ ...formData });
      setIsEditing(false);

      Alert.alert(
        t('common.success'),
        t('settings.personalInformation.updateSuccess'),
        [
          {
            text: t('common.ok'),
          },
        ],
      );
    } catch (error) {
      console.log('UpdateProfile error:', error);
      Alert.alert(
        t('common.error'),
        error?.message ||
          error?.errors?.[0] ||
          t('settings.personalInformation.updateError'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (initialFormData) {
      setFormData({ ...initialFormData });
    }
  };

  const personalInfoFields = [
    {
      key: 'name',
      label: t('settings.personalInformation.name'),
      placeholder: t('settings.personalInformation.namePlaceholder'),
      icon: 'person',
      required: true,
    },
    {
      key: 'phone',
      label: t('settings.personalInformation.phoneNumber'),
      placeholder: t('settings.personalInformation.phonePlaceholder'),
      icon: 'phone',
      keyboardType: 'phone-pad',
      required: true,
    },
  ];

  const rightComponent = (
    <TouchableOpacity
      style={styles.editButton}
      onPress={isEditing ? handleSave : handleEdit}
    >
      <CustomText style={styles.editButtonText}>
        {isEditing
          ? t('settings.personalInformation.save')
          : t('settings.personalInformation.edit')}
      </CustomText>
    </TouchableOpacity>
  );

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        {/* Header */}
        <CustomHeader
          title={t('settings.personalInformation.title')}
          onBackPress={handleBack}
          rightComponent={rightComponent}
        />

        {/* Content */}
        {loading && !isEditing ? (
          <View style={styles.loadingContainer}>
            <CustomLoading />
          </View>
        ) : (
          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Personal Information Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWrapper}>
                  <View style={styles.sectionBadge}>
                    <Icon name="person" size={16} color="#FFFFFF" />
                  </View>
                  <CustomText style={styles.sectionTitle}>
                    {t('settings.personalInformation.personalDetails')}
                  </CustomText>
                </View>
              </View>

              <View style={styles.fieldsContainer}>
                {personalInfoFields.map((field, index) => (
                  <View key={field.key} style={styles.fieldWrapper}>
                    <View style={styles.fieldIconWrapper}>
                      <View
                        style={[
                          styles.fieldIconBg,
                          isEditing && styles.fieldIconBgActive,
                        ]}
                      >
                        <Icon
                          name={field.icon}
                          size={18}
                          color={isEditing ? colors.primary : '#999'}
                        />
                      </View>
                    </View>
                    <View style={styles.fieldContentWrapper}>
                      <CustomText style={styles.fieldLabel}>
                        {field.label}
                        {field.required && (
                          <CustomText style={styles.required}> *</CustomText>
                        )}
                      </CustomText>
                      <CustomTextInput
                        placeholder={field.placeholder}
                        value={formData[field.key]}
                        onChangeText={value =>
                          handleInputChange(field.key, value)
                        }
                        editable={isEditing}
                        keyboardType={field.keyboardType}
                        style={[styles.input, isEditing && styles.inputActive]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Action Buttons */}
            {isEditing && (
              <View style={styles.actionButtonsContainer}>
                <CustomButton
                  title={
                    loading
                      ? t('settings.personalInformation.saving') || 'Saving...'
                      : t('settings.personalInformation.saveChanges')
                  }
                  onPress={handleSave}
                  style={styles.saveButton}
                  disabled={loading}
                />
                <TouchableOpacity
                  style={styles.cancelLink}
                  onPress={handleCancel}
                  disabled={loading}
                >
                  <CustomText style={styles.cancelLinkText}>
                    {t('settings.personalInformation.cancel')}
                  </CustomText>
                </TouchableOpacity>
              </View>
            )}

            {/* Information Notice */}
            <View style={styles.noticeContainer}>
              <View style={styles.noticeDot} />
              <View style={styles.noticeContent}>
                <CustomText style={styles.noticeTitle}>
                  {t('settings.personalInformation.importantNotice')}
                </CustomText>
                <CustomText style={styles.noticeText}>
                  {t('settings.personalInformation.noticeText')}
                </CustomText>
              </View>
            </View>

            <View style={styles.bottomSpacing} />
          </ScrollView>
        )}
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  editButton: {
    paddingHorizontal: scale(16),
    paddingVertical: scale(8),
    backgroundColor: colors.primary,
    borderRadius: scale(20),
    minWidth: scale(60),
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: scale(8),
  },
  section: {
    marginBottom: scale(24),
    paddingHorizontal: scale(20),
  },
  sectionHeaderRow: {
    marginBottom: scale(16),
  },
  sectionTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionBadge: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(8),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(10),
  },
  sectionBadgeAlt: {
    backgroundColor: '#6366F1',
  },
  sectionTitle: {
    fontSize: fontScale(17),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
  },
  fieldsContainer: {
    backgroundColor: '#FAFAFA',
    borderRadius: scale(16),
    paddingVertical: scale(8),
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  fieldWrapper: {
    flexDirection: 'row',
    paddingHorizontal: scale(16),
    paddingVertical: scale(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  fieldIconWrapper: {
    marginRight: scale(12),
    paddingTop: scale(8),
  },
  fieldIconBg: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(18),
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldIconBgActive: {
    backgroundColor: `${colors.primary}20`,
  },
  fieldContentWrapper: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#666',
    marginBottom: scale(6),
  },
  required: {
    color: '#EF4444',
    fontSize: fontScale(13),
  },
  input: {
    marginBottom: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: scale(4),
    minHeight: scale(28),
    fontSize: fontScale(14),
  },
  inputActive: {
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
  },
  actionButtonsContainer: {
    paddingHorizontal: scale(20),
    marginBottom: scale(24),
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: colors.primary,
    width: '100%',
    paddingVertical: scale(14),
    borderRadius: scale(12),
  },
  cancelLink: {
    paddingVertical: scale(12),
    marginTop: scale(8),
  },
  cancelLinkText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#999',
    textDecorationLine: 'underline',
  },
  noticeContainer: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    marginHorizontal: scale(20),
    paddingVertical: scale(16),
    paddingHorizontal: scale(16),
    borderRadius: scale(12),
    borderLeftWidth: scale(4),
    borderLeftColor: '#F59E0B',
    marginBottom: scale(16),
  },
  noticeDot: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: '#F59E0B',
    marginRight: scale(12),
    marginTop: scale(6),
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Bold',
    color: '#92400E',
    marginBottom: scale(4),
  },
  noticeText: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: '#92400E',
    lineHeight: scale(18),
  },
  bottomSpacing: {
    height: scale(20),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scale(40),
  },
});

export default PersonalInformation;
