import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  MainContainer,
  CustomText,
  CustomHeader,
  CustomTextInput,
  CustomButton,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';

const ContactUs = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleBack = () => {
    navigation.goBack();
  };

  const handlePhoneCall = () => {
    const phoneNumber = '+96261234567';
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {
      Alert.alert(t('common.error'), t('settings.contactUs.unableToCall'));
    });
  };

  const handleEmail = () => {
    const emailAddress = 'support@wber.com';
    const subject = encodeURIComponent('Support Request');
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    );

    Linking.openURL(
      `mailto:${emailAddress}?subject=${subject}&body=${body}`,
    ).catch(() => {
      Alert.alert(t('common.error'), t('settings.contactUs.unableToOpenEmail'));
    });
  };

  const handleWhatsApp = () => {
    const phoneNumber = '96261234567';
    const message = encodeURIComponent(t('settings.contactUs.whatsappMessage', { name, email }));

    Linking.openURL(
      `whatsapp://send?phone=${phoneNumber}&text=${message}`,
    ).catch(() => {
      Alert.alert(
        t('common.error'),
        t('settings.contactUs.whatsappNotInstalled'),
      );
    });
  };


  const contactMethods = [
    {
      id: 'phone',
      title: t('settings.contactUs.phone'),
      value: '+962775116201',
      icon: 'phone',
      action: handlePhoneCall,
      color: '#4CAF50',
    },
    {
      id: 'email',
      title: t('settings.contactUs.email'),
      value: 'support@wber.com',
      icon: 'email',
      action: handleEmail,
      color: '#2196F3',
    },
    {
      id: 'whatsapp',
      title: 'WhatsApp',
      value: '+962775116201',
      icon: 'chat',
      action: handleWhatsApp,
      color: '#25D366',
    },
  ];

  const faqItems = [
    {
      id: 1,
      question: t('settings.contactUs.faq1Question'),
      answer: t('settings.contactUs.faq1Answer'),
    },
    {
      id: 2,
      question: t('settings.contactUs.faq2Question'),
      answer: t('settings.contactUs.faq2Answer'),
    },
    {
      id: 3,
      question: t('settings.contactUs.faq3Question'),
      answer: t('settings.contactUs.faq3Answer'),
    },
    {
      id: 4,
      question: t('settings.contactUs.faq4Question'),
      answer: t('settings.contactUs.faq4Answer'),
    },
  ];

  const renderContactMethod = method => (
    <TouchableOpacity
      key={method.id}
      style={styles.contactMethodCard}
      onPress={method.action}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.contactIconContainer,
          { backgroundColor: `${method.color}15` },
        ]}
      >
        <Icon name={method.icon} size={24} color={method.color} />
      </View>
      <View style={styles.contactMethodContent}>
        <CustomText style={styles.contactMethodTitle}>
          {method.title}
        </CustomText>
        <CustomText style={styles.contactMethodValue}>
          {method.value}
        </CustomText>
      </View>
      <Icon name="chevron-right" size={20} color="#999" />
    </TouchableOpacity>
  );

  const renderFAQItem = item => (
    <View key={item.id} style={styles.faqItem}>
      <CustomText style={styles.faqQuestion}>{item.question}</CustomText>
      <CustomText style={styles.faqAnswer}>{item.answer}</CustomText>
    </View>
  );

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        <CustomHeader
          title={t('settings.contactUs.title')}
          onBackPress={handleBack}
        />

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Welcome Section */}
          <View style={styles.welcomeCard}>
            <View style={styles.welcomeIconContainer}>
              <Icon name="support-agent" size={32} color={colors.primary} />
            </View>
            <View style={styles.welcomeContent}>
              <CustomText style={styles.welcomeTitle}>
                {t('settings.contactUs.getInTouch')}
              </CustomText>
              <CustomText style={styles.welcomeText}>
                {t('settings.contactUs.getInTouchDescription')}
              </CustomText>
            </View>
          </View>

          {/* Contact Methods */}
          <View style={styles.sectionContainer}>
            <CustomText style={styles.sectionTitle}>
              {t('settings.contactUs.contactMethods')}
            </CustomText>
            {contactMethods.map(renderContactMethod)}
          </View>

          {/* Business Hours */}
          <View style={styles.businessHoursCard}>
            <View style={styles.businessHoursHeader}>
              <Icon name="schedule" size={20} color={colors.primary} />
              <CustomText style={styles.businessHoursTitle}>
                {t('settings.contactUs.businessHours')}
              </CustomText>
            </View>
            <CustomText style={styles.businessHoursText}>
              {t('settings.contactUs.hoursValue')}
            </CustomText>
            <CustomText style={styles.businessHoursSubtext}>
              {t('settings.contactUs.hoursInfo')}
            </CustomText>
          </View>

          {/* FAQ Section */}
          <View style={styles.faqContainer}>
            <CustomText style={styles.sectionTitle}>
              {t('settings.contactUs.faq')}
            </CustomText>
            {faqItems.map(renderFAQItem)}
          </View>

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
  welcomeCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginBottom: scale(24),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  welcomeIconContainer: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
  },
  welcomeContent: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginBottom: scale(8),
  },
  welcomeText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(20),
  },
  sectionContainer: {
    marginBottom: scale(24),
  },
  sectionTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginBottom: scale(16),
  },
  contactMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    padding: scale(16),
    marginBottom: scale(12),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  contactIconContainer: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
  },
  contactMethodContent: {
    flex: 1,
  },
  contactMethodTitle: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#1A1A1A',
    marginBottom: scale(2),
  },
  contactMethodValue: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
  },
  businessHoursCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    padding: scale(16),
    marginBottom: scale(24),
    borderLeftWidth: scale(4),
    borderLeftColor: '#4CAF50',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  businessHoursHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(8),
    gap: scale(8),
  },
  businessHoursTitle: {
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
  },
  businessHoursText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#4CAF50',
    marginBottom: scale(4),
  },
  businessHoursSubtext: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginBottom: scale(24),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  formField: {
    marginBottom: scale(16),
  },
  fieldLabel: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#333',
    marginBottom: scale(8),
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: scale(8),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
    paddingHorizontal: scale(12),
    paddingVertical: scale(12),
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
  },
  textArea: {
    height: scale(100),
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: scale(12),
    paddingVertical: scale(14),
    marginTop: scale(8),
  },
  faqContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginBottom: scale(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  faqItem: {
    marginBottom: scale(16),
    paddingBottom: scale(16),
    borderBottomWidth: scale(1),
    borderBottomColor: '#F0F0F0',
  },
  faqQuestion: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#1A1A1A',
    marginBottom: scale(6),
  },
  faqAnswer: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(18),
  },
  bottomSpacing: {
    height: scale(20),
  },
});

export default ContactUs;
