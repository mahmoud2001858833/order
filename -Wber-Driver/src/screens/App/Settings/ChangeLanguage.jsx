import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import {
  MainContainer,
  CustomText,
  CustomButton,
  CustomHeader,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';
import { changeLanguage, i18n } from '../../../assets/constants';
import Icon from 'react-native-vector-icons/MaterialIcons';

const ChangeLanguage = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language);

  const languages = [
    {
      id: 'en',
      name: 'English',
      nativeName: 'English',
      flag: '🇺🇸',
      description: 'United States',
    },
    {
      id: 'ar',
      name: 'Arabic',
      nativeName: 'العربية',
      flag: '🇸🇦',
      description: 'Saudi Arabia',
    },
  ];

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSave = async () => {
    await changeLanguage(selectedLanguage);
    navigation.goBack();
  };

  const handleLanguageSelect = languageId => {
    setSelectedLanguage(languageId);
  };

  const renderLanguageCard = language => {
    const isSelected = selectedLanguage === language.id;
    
    return (
      <TouchableOpacity
        key={language.id}
        style={[
          styles.languageCard,
          isSelected && styles.selectedCard,
        ]}
        onPress={() => handleLanguageSelect(language.id)}
        activeOpacity={0.7}
      >
        {isSelected && <View style={styles.selectedLine} />}
        
        <View style={styles.cardContent}>
          <View style={[styles.flagContainer, isSelected && styles.flagContainerActive]}>
            <CustomText style={styles.flagIcon}>{language.flag}</CustomText>
          </View>
          
          <View style={styles.languageInfo}>
            <CustomText style={[styles.languageName, isSelected && styles.languageNameActive]}>
              {language.name}
            </CustomText>
            <CustomText style={[styles.languageNative, isSelected && styles.languageNativeActive]}>
              {language.nativeName}
            </CustomText>
            <CustomText style={styles.languageDescription}>
              {language.description}
            </CustomText>
          </View>
        </View>

        <View style={[styles.checkContainer, isSelected && styles.checkContainerActive]}>
          {isSelected && (
            <Icon name="check" size={20} color="#FFFFFF" />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        <CustomHeader
          title={t('settings.changeLanguage.title')}
          onBackPress={handleBack}
        />

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.infoIconContainer}>
              <Icon name="language" size={24} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <CustomText style={styles.infoTitle}>
                {t('settings.changeLanguage.chooseLanguage')}
              </CustomText>
              <CustomText style={styles.infoText}>
                {t('settings.changeLanguage.selectPreferredLanguage')}
              </CustomText>
            </View>
          </View>

          {/* Language Options */}
          <View style={styles.languageContainer}>
            {languages.map(renderLanguageCard)}
          </View>

          {/* Current Language Indicator */}
          <View style={styles.currentLanguageCard}>
            <Icon name="info-outline" size={18} color="#666" />
            <CustomText style={styles.currentLanguageText}>
              {t('settings.changeLanguage.currentLanguage')}: {' '}
              <CustomText style={styles.currentLanguageBold}>
                {languages.find(lang => lang.id === i18n.language)?.name || 'English'}
              </CustomText>
            </CustomText>
          </View>
        </ScrollView>

        {/* Save Button */}
        <View style={styles.saveButtonContainer}>
          <CustomButton
            title={t('settings.changeLanguage.save')}
            onPress={handleSave}
            style={styles.saveButton}
          />
        </View>
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scale(20),
    paddingTop: scale(20),
    paddingBottom: scale(20),
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(16),
    marginBottom: scale(24),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoIconContainer: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
    marginBottom: scale(4),
  },
  infoText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(18),
  },
  languageContainer: {
    gap: scale(12),
  },
  languageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(18),
    borderWidth: scale(2),
    borderColor: '#E8E8E8',
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  selectedCard: {
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.15,
    elevation: 3,
  },
  selectedLine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: scale(4),
    backgroundColor: colors.primary,
    borderTopLeftRadius: scale(16),
    borderBottomLeftRadius: scale(16),
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flagContainer: {
    width: scale(56),
    height: scale(56),
    borderRadius: scale(28),
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
  },
  flagContainerActive: {
    backgroundColor: `${colors.primary}20`,
  },
  flagIcon: {
    fontSize: fontScale(32),
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#333',
    marginBottom: scale(2),
  },
  languageNameActive: {
    color: colors.primary,
  },
  languageNative: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#666',
    marginBottom: scale(2),
  },
  languageNativeActive: {
    color: colors.primary,
  },
  languageDescription: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: '#999',
  },
  checkContainer: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: '#E8E8E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkContainerActive: {
    backgroundColor: colors.primary,
  },
  currentLanguageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: scale(12),
    padding: scale(14),
    marginTop: scale(24),
    gap: scale(8),
  },
  currentLanguageText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    flex: 1,
  },
  currentLanguageBold: {
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
  },
  saveButtonContainer: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(20),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: scale(12),
    paddingVertical: scale(16),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default ChangeLanguage;