/* eslint-disable react/no-unstable-nested-components */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { MainContainer, CustomText, CustomHeader } from '../../../components';
import { useAppTranslation } from '../../../context/useTranslation';
import { colors } from '../../../assets/style/colors';

const PrivacyPolicy = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [expandedSections, setExpandedSections] = useState({});

  const policyData = [
    {
      id: 1,
      title: t('settings.privacyPolicy.sections.informationWeCollect.title'),
      content: t('settings.privacyPolicy.sections.informationWeCollect.content'),
    },
    {
      id: 2,
      title: t('settings.privacyPolicy.sections.disclaimer.title'),
      content: t('settings.privacyPolicy.sections.disclaimer.content'),
    },
    {
      id: 3,
      title: t('settings.privacyPolicy.sections.howWeUseInformation.title'),
      content: t('settings.privacyPolicy.sections.howWeUseInformation.content'),
    },
    {
      id: 4,
      title: t('settings.privacyPolicy.sections.dataSecurity.title'),
      content: t('settings.privacyPolicy.sections.dataSecurity.content'),
    },
    {
      id: 5,
      title: t('settings.privacyPolicy.sections.privacyRights.title'),
      content: t('settings.privacyPolicy.sections.privacyRights.content'),
    },
    {
      id: 6,
      title: t('settings.privacyPolicy.sections.cookiesAndTracking.title'),
      content: t('settings.privacyPolicy.sections.cookiesAndTracking.content'),
    },
    {
      id: 7,
      title: t('settings.privacyPolicy.sections.thirdPartyServices.title'),
      content: t('settings.privacyPolicy.sections.thirdPartyServices.content'),
    },
    {
      id: 8,
      title: t('settings.privacyPolicy.sections.dataRetention.title'),
      content: t('settings.privacyPolicy.sections.dataRetention.content'),
    },
    {
      id: 9,
      title: t('settings.privacyPolicy.sections.childrensPrivacy.title'),
      content: t('settings.privacyPolicy.sections.childrensPrivacy.content'),
    },
    {
      id: 10,
      title: t('settings.privacyPolicy.sections.policyUpdates.title'),
      content: t('settings.privacyPolicy.sections.policyUpdates.content'),
    },
    {
      id: 11,
      title: t('settings.privacyPolicy.sections.contactUs.title'),
      content: t('settings.privacyPolicy.sections.contactUs.content'),
    },
  ];

  const toggleSection = id => {
    setExpandedSections(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const PolicySection = ({ section }) => {
    const isExpanded = expandedSections[section.id];

    return (
      <View style={styles.sectionContainer}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection(section.id)}
          activeOpacity={0.7}
        >
          <View style={styles.headerLeft}>
            <Icon
              name={isExpanded ? 'chevron-down' : 'chevron-forward'}
              size={24}
              color={colors.primary}
            />
            <CustomText style={styles.sectionTitle}>{section.id}. {section.title}</CustomText>
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.sectionContent}>
            <CustomText style={styles.sectionText}>
              {section.content}
            </CustomText>
          </View>
        )}
      </View>
    );
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <CustomHeader 
          navigation={navigation}
          title={t('settings.privacyPolicy.title')}
        />

        <View style={styles.policyHeader}>
          <Icon name="shield-checkmark" size={40} color={colors.primary} />
          <CustomText style={styles.policyHeaderText}>
            {t('settings.privacyPolicy.headerText')}
          </CustomText>
          <CustomText style={styles.policyHeaderSubtext}>
            {t('settings.privacyPolicy.lastUpdated')}
          </CustomText>
        </View>

        <FlatList
          data={policyData}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => <PolicySection section={item} />}
          scrollEnabled={true}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />

        {/* <View style={styles.footer}>
          <CustomText style={styles.footerText}>
            {t('settings.privacyPolicy.footerText')}
          </CustomText>
          <CustomText style={styles.footerSmallText}>{t('settings.privacyPolicy.version')}</CustomText>
        </View> */}
      </View>
    </MainContainer>
  );
};

export default PrivacyPolicy;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  policyHeader: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: colors.secondary,
  },
  policyHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginTop: 12,
  },
  policyHeaderSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 24,
  },
  sectionContainer: {
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#F8F8F8',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  sectionText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4,
  },
  footerSmallText: {
    fontSize: 11,
    color: '#CCC',
  },
});
