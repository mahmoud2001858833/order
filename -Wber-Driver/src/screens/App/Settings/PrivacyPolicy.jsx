import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  MainContainer,
  CustomText,
  CustomHeader,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';

const PrivacyPolicy = ({ navigation }) => {
  const { t } = useAppTranslation();

  const handleBack = () => {
    navigation.goBack();
  };

  const privacySections = [
    {
      id: 'introduction',
      title: t('privacyPolicy.introduction.title'),
      content: t('privacyPolicy.introduction.content'),
      icon: 'info',
    },
    {
      id: 'disclaimer',
      title: t('privacyPolicy.disclaimer.title'),
      content: t('privacyPolicy.disclaimer.content'),
      icon: 'shield',
    },
    {
      id: 'dataCollection',
      title: t('privacyPolicy.dataCollection.title'),
      content: t('privacyPolicy.dataCollection.content'),
      icon: 'data-usage',
    },
    {
      id: 'dataUsage',
      title: t('privacyPolicy.dataUsage.title'),
      content: t('privacyPolicy.dataUsage.content'),
      icon: 'how-to-reg',
    },
    {
      id: 'dataSharing',
      title: t('privacyPolicy.dataSharing.title'),
      content: t('privacyPolicy.dataSharing.content'),
      icon: 'share',
    },
    {
      id: 'dataSecurity',
      title: t('privacyPolicy.dataSecurity.title'),
      content: t('privacyPolicy.dataSecurity.content'),
      icon: 'security',
    },
    {
      id: 'userRights',
      title: t('privacyPolicy.userRights.title'),
      content: t('privacyPolicy.userRights.content'),
      icon: 'account-balance',
    },
    {
      id: 'cookies',
      title: t('privacyPolicy.cookies.title'),
      content: t('privacyPolicy.cookies.content'),
      icon: 'cookie',
    },
    {
      id: 'updates',
      title: t('privacyPolicy.updates.title'),
      content: t('privacyPolicy.updates.content'),
      icon: 'update',
    },
    {
      id: 'contact',
      title: t('privacyPolicy.contact.title'),
      content: t('privacyPolicy.contact.content'),
      icon: 'contact-support',
    },
  ];

  const renderPrivacySection = (section) => (
    <View key={section.id} style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIconContainer}>
          <Icon name={section.icon} size={20} color={colors.primary} />
        </View>
        <CustomText style={styles.sectionTitle}>{section.title}</CustomText>
      </View>
      <CustomText style={styles.sectionContent}>{section.content}</CustomText>
    </View>
  );

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        <CustomHeader
          title={t('privacyPolicy.title')}
          onBackPress={handleBack}
        />

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.introCard}>
            <View style={styles.introIconContainer}>
              <Icon name="privacy-tip" size={32} color={colors.primary} />
            </View>
            <View style={styles.introContent}>
              <CustomText style={styles.introTitle}>
                {t('privacyPolicy.welcomeTitle')}
              </CustomText>
              <CustomText style={styles.introText}>
                {t('privacyPolicy.welcomeText')}
              </CustomText>
            </View>
          </View>

          <View style={styles.lastUpdatedCard}>
            <Icon name="schedule" size={16} color="#666" />
            <CustomText style={styles.lastUpdatedText}>
              {t('privacyPolicy.lastUpdated')}: {t('privacyPolicy.updateDate')}
            </CustomText>
          </View>

          {privacySections.map(renderPrivacySection)}

          <View style={styles.bottomSpacing} />
        </ScrollView>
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
  introCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginBottom: scale(20),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  introIconContainer: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
  },
  introContent: {
    flex: 1,
  },
  introTitle: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginBottom: scale(8),
  },
  introText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(20),
  },
  lastUpdatedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: scale(12),
    padding: scale(12),
    marginBottom: scale(20),
    gap: scale(8),
  },
  lastUpdatedText: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    padding: scale(16),
    marginBottom: scale(16),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(12),
  },
  sectionIconContainer: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
  },
  sectionTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    flex: 1,
  },
  sectionContent: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: '#444',
    lineHeight: scale(22),
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginTop: scale(20),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(12),
    gap: scale(8),
  },
  contactTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
  },
  contactText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(20),
    marginBottom: scale(16),
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: scale(12),
    paddingVertical: scale(12),
    paddingHorizontal: scale(16),
    gap: scale(8),
  },
  contactButtonText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#FFFFFF',
  },
  bottomSpacing: {
    height: scale(20),
  },
});

export default PrivacyPolicy;
