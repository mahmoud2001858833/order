import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  MainContainer,
  CustomText,
  CustomHeader,
  CustomLoading,
  CustomButton,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';
import {
  GetSubscribe,
  Status,
  GetSubscribeStatus,
  GetPayment,
  SuccessPayment,
} from '../../../hook/api';
import { useFocusEffect } from '@react-navigation/native';
import { WebView } from 'react-native-webview';

const Subscribe = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [subscribe, setSubscribe] = useState(false);
  const [sessionId, setSession] = useState();
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
  });
  const [paymentUrl, setPaymentUrl] = useState(null);

  const getData = async () => {
    try {
      const response = await Status();
      setSubscribe(response?.has_active_subscription);
    } catch (error) {
      console.log('error', error);
    }
  };

  const getSubscriptionStatus = async () => {
    try {
      setLoading(true);
      const response = await GetSubscribeStatus();
      console.log('subscription status ::', response);
      setSubscriptionStatus(response);
    } catch (error) {
      console.log('subscription status error: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!subscribe || !subscriptionStatus) return;

    // Find the expiry date field (could be expires_at, end_date, expiry_date, etc.)
    const expiryDate =
      subscriptionStatus?.expires_at ||
      subscriptionStatus?.end_date ||
      subscriptionStatus?.expiry_date ||
      subscriptionStatus?.expires_at_date;

    if (!expiryDate) {
      console.log('No expiry date found in subscription status');
      return;
    }

    const updateCountdown = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiryDate).getTime();
      const difference = expiry - now;

      if (difference <= 0) {
        setCountdown({ days: 0, hours: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );

      setCountdown({ days, hours });
    };

    // Update immediately
    updateCountdown();

    // Update every second
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [subscribe, subscriptionStatus]);

  console.log('subscribe ::', subscribe);

  const getSubscribe = async () => {
    try {
      setLoading(true);
      const response = await GetSubscribe();
      console.log('get subscribe ::', response);
      setSubscriptionPlans(response);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      getData();
      if (subscribe) {
        getSubscriptionStatus();
      } else {
        getSubscribe();
      }
    }, [subscribe]),
  );

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSubscribe = async plan => {
    if (!plan) {
      Alert.alert(t('common.error'), t('settings.subscribe.selectPlan'));
      return;
    }

    setLoading(true);
    try {
      const response = await GetPayment(plan?.id);
      console.log('get payment ::', response);
      const checkoutUrl =
        response?.data?.checkout_url ||
        response?.checkout_url ||
        response?.data?.url;

      setSession(response?.data?.session_id);

      if (!checkoutUrl) {
        Alert.alert(
          t('common.error'),
          t('settings.subscribe.errorMessage') ||
            'Unable to start payment. Please try again.',
        );
        return;
      }

      setPaymentUrl(checkoutUrl);
    } catch (error) {
      Alert.alert(
        t('common.error'),
        error?.message || t('settings.subscribe.errorMessage'),
      );
    } finally {
      setLoading(false);
    }
  };

  const renderPlanCard = plan => {
    const isSelected = selectedPlan?.id === plan.id;

    return (
      <TouchableOpacity
        key={plan?.id}
        style={[styles.planCard, isSelected && styles.planCardSelected]}
        onPress={() => setSelectedPlan(plan)}
        activeOpacity={0.7}
      >
        <View style={styles.planHeader}>
          <View style={styles.planIconContainer}>
            <Icon
              name="subscriptions"
              size={scale(32)}
              color={colors.primary}
            />
          </View>
          <View style={styles.planTitleContainer}>
            <CustomText style={styles.planName}>{plan?.type}</CustomText>
            <View style={styles.priceContainer}>
              <CustomText style={styles.priceAmount}>
                {plan?.amount} {t('common.currency')}
              </CustomText>
              <CustomText style={styles.priceDuration}>
                /{plan?.duration_days} {t('settings.subscribe.days')}
              </CustomText>
            </View>
          </View>
        </View>

        {isSelected && (
          <View style={styles.selectedIndicator}>
            <Icon name="check" size={scale(20)} color={colors.white} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const handlePaymentRedirect = async url => {
    if (url.includes('/subscription/success')) {
      setPaymentUrl(null);
      setSelectedPlan(null);
      try {
        const response = await SuccessPayment(sessionId);
        console.log('SuccessPayment response', response);

        Alert.alert(
          t('common.success'),
          t('settings.subscribe.successMessage') ||
            'Payment completed successfully!',
          [
            {
              text: 'OK',
              onPress: () => {
                getData();
                getSubscriptionStatus();
              },
            },
          ],
        );
      } catch (error) {
        console.log('error error', error);
        Alert.alert(t('common.error'), t('settings.subscribe.errorMessage'), [
          {
            text: 'OK',
            onPress: () => {
              getData();
              getSubscriptionStatus();
            },
          },
        ]);
      }
      return true;
    }

    if (url.includes('/subscription/cancel')) {
      setPaymentUrl(null);
      Alert.alert(t('common.info'), t('settings.subscribe.paymentCancelled'));
      return true;
    }

    return false;
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      {loading ? (
        <View style={styles.loadingContainer}>
          <CustomLoading />
        </View>
      ) : (
        <View style={styles.container}>
          {paymentUrl ? (
            <WebView
              source={{ uri: paymentUrl }}
              style={styles.webView}
              startInLoadingState
              onNavigationStateChange={navState => {
                handlePaymentRedirect(navState.url);
              }}
              onError={syntheticEvent => {
                const { nativeEvent } = syntheticEvent;
                // ERR_CONNECTION_REFUSED (-6) means redirect to localhost happened
                if (nativeEvent.code === -6 && nativeEvent.url) {
                  handlePaymentRedirect(nativeEvent.url);
                }
              }}
              renderLoading={() => (
                <View style={styles.loadingContainer}>
                  <CustomLoading />
                </View>
              )}
            />
          ) : (
            <>
              <CustomHeader
                title={t('settings.subscribe.title')}
                onBackPress={handleBack}
              />

              <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                <View style={styles.headerSection}>
                  <View style={styles.headerIconContainer}>
                    <Icon
                      name="subscriptions"
                      size={scale(48)}
                      color={colors.primary}
                    />
                  </View>
                  {subscribe ? (
                    <>
                      <CustomText style={styles.headerTitle}>
                        {t('settings.subscribe.activeSubscription') ||
                          'Active Subscription'}
                      </CustomText>
                      <View style={styles.countdownContainer}>
                        <View style={styles.countdownItem}>
                          <CustomText style={styles.countdownValue}>
                            {countdown.days}
                          </CustomText>
                          <CustomText style={styles.countdownLabel}>
                            {t('settings.subscribe.days')}
                          </CustomText>
                        </View>
                        <CustomText style={styles.countdownSeparator}>
                          :
                        </CustomText>
                        <View style={styles.countdownItem}>
                          <CustomText style={styles.countdownValue}>
                            {String(countdown.hours).padStart(2, '0')}
                          </CustomText>
                          <CustomText style={styles.countdownLabel}>
                            {t('settings.subscribe.hours') || 'Hours'}
                          </CustomText>
                        </View>
                      </View>
                      <CustomText style={styles.headerSubtitle}>
                        {t('settings.subscribe.timeRemaining') ||
                          'Time remaining until subscription expires'}
                      </CustomText>
                    </>
                  ) : (
                    subscriptionPlans?.length > 1 && (
                      <>
                        <CustomText style={styles.headerTitle}>
                          {t('settings.subscribe.choosePlan')}
                        </CustomText>
                        <CustomText style={styles.headerSubtitle}>
                          {t('settings.subscribe.subtitle')}
                        </CustomText>
                      </>
                    )
                  )}
                </View>

                <View style={styles.plansContainer}>
                  {subscriptionPlans?.length > 0 &&
                    subscriptionPlans?.map(renderPlanCard)}
                </View>

                {/* <View style={styles.infoCard}>
                <View style={styles.infoHeader}>
                  <Icon name="info" size={scale(24)} color={colors.info} />
                  <CustomText style={styles.infoTitle}>
                    {t('settings.subscribe.benefits')}
                  </CustomText>
                </View>
                <CustomText style={styles.infoText}>
                  {t('settings.subscribe.benefitsDescription')}
                </CustomText>
              </View> */}

                <View style={styles.bottomSpacing} />
              </ScrollView>

              <View style={styles.footer}>
                <CustomButton
                  title={
                    selectedPlan
                      ? `${t('settings.subscribe.subscribe')} - ${
                          selectedPlan.amount
                        } ${t('common.currency')}`
                      : t('settings.subscribe.selectPlan')
                  }
                  onPress={() => handleSubscribe(selectedPlan)}
                  disabled={!selectedPlan || loading}
                  loading={loading}
                  style={styles.subscribeButton}
                />
              </View>
            </>
          )}
        </View>
      )}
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
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: scale(32),
  },
  headerIconContainer: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scale(16),
  },
  headerTitle: {
    fontSize: fontScale(24),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginBottom: scale(8),
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  plansContainer: {
    marginBottom: scale(24),
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: scale(20),
    marginBottom: scale(16),
    borderWidth: scale(2),
    borderColor: '#E5E5E5',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  planCardSelected: {
    borderColor: colors.primary,
  },
  popularPlan: {
    borderColor: colors.warning,
    borderWidth: scale(2),
  },
  popularBadge: {
    position: 'absolute',
    top: scale(-10),
    right: scale(20),
    backgroundColor: colors.warning,
    paddingHorizontal: scale(12),
    paddingVertical: scale(4),
    borderRadius: scale(12),
    zIndex: 1,
  },
  popularBadgeText: {
    fontSize: fontScale(10),
    fontFamily: 'BalooBhai2-Bold',
    color: '#FFFFFF',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(20),
  },
  planIconContainer: {
    width: scale(56),
    height: scale(56),
    borderRadius: scale(28),
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
  },
  planTitleContainer: {
    flex: 1,
  },
  planName: {
    fontSize: fontScale(20),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginBottom: scale(4),
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceAmount: {
    fontSize: fontScale(28),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
  },
  priceDuration: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
    marginLeft: scale(4),
  },
  featuresContainer: {
    marginTop: scale(4),
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(12),
  },
  featureIcon: {
    marginRight: scale(12),
  },
  featureText: {
    flex: 1,
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: '#444',
    lineHeight: scale(20),
  },
  selectedIndicator: {
    position: 'absolute',
    top: scale(16),
    right: scale(16),
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: '#F0F7FF',
    borderRadius: scale(12),
    padding: scale(16),
    borderLeftWidth: scale(4),
    borderLeftColor: colors.info,
    marginBottom: scale(20),
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(8),
  },
  infoTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#1A1A1A',
    marginLeft: scale(12),
  },
  infoText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#666',
    lineHeight: scale(20),
  },
  footer: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(16),
    backgroundColor: '#FFFFFF',
    borderTopWidth: scale(1),
    borderTopColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 5,
  },
  subscribeButton: {
    backgroundColor: colors.primary,
    paddingVertical: scale(16),
    borderRadius: scale(12),
    gap: scale(10),
  },
  bottomSpacing: {
    height: scale(20),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: scale(20),
    paddingHorizontal: scale(20),
  },
  countdownItem: {
    alignItems: 'center',
    minWidth: scale(60),
  },
  countdownValue: {
    fontSize: fontScale(32),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
    marginBottom: scale(4),
  },
  countdownLabel: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
  },
  countdownSeparator: {
    fontSize: fontScale(24),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
    marginHorizontal: scale(8),
    marginTop: scale(-16),
  },
  webView: {
    flex: 1,
  },
});

export default Subscribe;
