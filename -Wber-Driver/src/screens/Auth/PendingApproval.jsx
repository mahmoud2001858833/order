import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  MainContainer,
  CustomText,
  CustomButton,
  CustomLoading,
} from '../../components';
import { colors } from '../../assets/style/colors';
import { scale, fontScale } from '../../assets/style/ScreenSize';
import { useAppTranslation } from '../../context/useTranslation';
import LottieView from 'lottie-react-native';
import { Status } from '../../hook/api';
import { CommonActions } from '@react-navigation/native';

export const PendingApproval = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const response = await Status();
      console.log('response in PendingApproval', response);
      if (response?.is_driver_verified) {
        Alert.alert(t('auth.worning'), t('auth.subscribeMessage'));
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'AppN' }],
          }),
        );
      } else {
        Alert.alert(
          t('auth.pendingApproval.title'),
          t('auth.pendingApproval.subtitle'),
        );
      }
      setIsRefreshing(false);
    } catch (error) {
      console.log('error in PendingApproval', error);
      setIsRefreshing(false);
      Alert.alert(t('error'), t('something_went_wrong'));
    }
  };

  const handleBackToSignIn = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'AuthN' }],
      }),
    );
  };

  const textAlign = isRTL ? 'right' : 'left';

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.titleSection}>
            <CustomText style={styles.title} align={textAlign}>
              {t('auth.pendingApproval.title')}
            </CustomText>
            <CustomText style={styles.subtitle} align={textAlign}>
              {t('auth.pendingApproval.subtitle')}
            </CustomText>
          </View>

          <View style={styles.descriptionContainer}>
            <View style={styles.descriptionCard}>
              <View style={styles.descriptionIconContainer}>
                <Icon name="info" size={scale(24)} color={colors.primary} />
              </View>
              <CustomText style={styles.description} align={textAlign}>
                {t('auth.pendingApproval.description')}
              </CustomText>
            </View>
          </View>

          {/* Status Indicator */}
          <View style={styles.statusContainer}>
            <View style={{ width: scale(150), height: scale(150) }}>
              <LottieView
                source={require('../../assets/lottie/pending.json')}
                autoPlay
                loop
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
              />
            </View>
            <CustomText style={styles.statusText} align="center">
              {t('auth.pendingApproval.reviewing') ||
                'Reviewing your documents...'}
            </CustomText>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <CustomButton
              title={t('auth.pendingApproval.refreshButton')}
              onPress={handleRefresh}
              loading={isRefreshing}
              style={styles.primaryButton}
            />

            <CustomButton
              title={t('auth.pendingApproval.backToSignIn')}
              onPress={handleBackToSignIn}
              variant="secondary"
              style={styles.secondaryButton}
              textStyle={styles.secondaryButtonText}
            />
          </View>

          {/* <TouchableOpacity
            style={styles.supportContainer}
            onPress={handleContactSupport}
            activeOpacity={0.7}
          >
            <View style={styles.supportContent}>
              <Icon name="support" size={scale(20)} color={colors.primary} />
              <View style={styles.supportTextContainer}>
                <CustomText style={styles.supportPrompt} align="center">
                  {t('auth.pendingApproval.supportPrompt')}
                </CustomText>
                <CustomText style={styles.supportLink} align="center">
                  {t('auth.pendingApproval.contactSupport')}
                </CustomText>
              </View>
            </View>
          </TouchableOpacity> */}
        </View>
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: scale(20),
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: scale(32),
  },
  iconBackground: {
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSection: {
    marginBottom: scale(24),
    paddingHorizontal: scale(20),
  },
  title: {
    fontSize: fontScale(28),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.bold,
    marginBottom: scale(12),
  },
  subtitle: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.gray,
    lineHeight: scale(26),
  },
  descriptionContainer: {
    width: '100%',
    marginBottom: scale(32),
  },
  descriptionCard: {
    backgroundColor: colors.secondary,
    borderRadius: scale(16),
    padding: scale(20),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  descriptionIconContainer: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: `${colors.primary}30`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
    marginTop: scale(2),
  },
  description: {
    flex: 1,
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
    lineHeight: scale(24),
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: scale(32),
  },
  loaderContainer: {
    marginBottom: scale(16),
  },
  statusText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Medium',
    color: colors.gray,
  },
  actionsContainer: {
    width: '100%',
    marginBottom: scale(24),
  },
  primaryButton: {
    marginBottom: scale(12),
    backgroundColor: colors.primary,
    paddingVertical: scale(16),
    borderRadius: scale(12),
  },
  secondaryButton: {
    backgroundColor: colors.lightGray,
    paddingVertical: scale(16),
    borderRadius: scale(12),
  },
  secondaryButtonText: {
    color: colors.bold,
    fontFamily: 'BalooBhai2-SemiBold',
  },
  supportContainer: {
    width: '100%',
    paddingVertical: scale(16),
    paddingHorizontal: scale(20),
    backgroundColor: '#FAFAFA',
    borderRadius: scale(12),
    borderWidth: scale(1),
    borderColor: '#E5E5E5',
  },
  supportContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTextContainer: {
    marginLeft: scale(12),
    alignItems: 'center',
  },
  supportPrompt: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
    marginBottom: scale(4),
  },
  supportLink: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.primary,
  },
});

export default PendingApproval;
