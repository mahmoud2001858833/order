/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  MainContainer,
  CustomButton,
  CustomText,
  CustomHeader,
  Loading,
} from '../../../components';
import { CommonActions } from '@react-navigation/native';
import { useAppTranslation } from '../../../context/useTranslation';
import { colors } from '../../../assets/style/colors';
import { cancelTrip, getCancelReason } from '../../../hook/api';
import { i18n } from '../../../assets/constants';

const CancelRide = ({ navigation, route }) => {
  const { t } = useAppTranslation();
  const { tripId } = route.params || {};

  const [selectedReason, setSelectedReason] = useState(null);
  const [otherReason, setOtherReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [loading, setLoading] = useState(false);

  const [cancellationReasons, setCancellationReasons] = useState();

  const GetCancelReason = async () => {
    try {
      setLoading(true);
      const response = await getCancelReason();
      console.log('response', response);

      // Transform the API response to match the expected format
      const transformedReasons = response.map(item => ({
        id: item.id.toString(),
        title: i18n.language === 'ar' ? item.reason_ar : item.reason_en,
        reason: i18n.language === 'ar' ? item.reason_ar : item.reason_en,
        isSelected: false,
      }));

      setCancellationReasons(transformedReasons);
    } catch (error) {
      console.log('error', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    GetCancelReason();
  }, []);

  const handleReasonSelect = id => {
    setSelectedReason(id);
    setOtherReason('');
  };

  const handleCancelRide = async () => {
    if (!selectedReason) {
      Alert.alert(t('errors.error'), t('trip.cancelRide.selectReasonError'));
      return;
    }

    if (selectedReason === 6 && otherReason.trim() === '') {
      Alert.alert(t('errors.error'), t('trip.cancelRide.provideDetailsError'));
      return;
    }

    setIsCancelling(true);
    const reason =
      selectedReason === '8'
        ? otherReason
        : cancellationReasons.find(r => r.id === selectedReason)?.reason;

    console.log('Cancelling ride with tripId:', tripId);
    console.log('Cancelling ride with selectedReason:', selectedReason);
    console.log('Cancelling ride with otherReason:', otherReason);
    console.log('Cancelling ride with reason:', reason);

    try {
      const response = await cancelTrip(tripId, selectedReason, otherReason);
      console.log('cancelTrip response:', response);
      Alert.alert(
        t('trip.cancelRide.rideCancelled'),
        t('trip.cancelRide.rideCancelledMessage'),
      );
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'MainDrawer' }],
        }),
      );
    } catch (error) {
      console.log('cancelTrip error:', error);
      console.log('Error details:', {
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status
      });
      if (error.includes('Trip cannot be cancelled at this stage.')) {
        Alert.alert(t('errors.error'), t('errors.cancel'));
      } else {
        Alert.alert(
          t('errors.error'),
          t('trip.cancelRide.genericError'),
        );
      }
    } finally {
      setIsCancelling(false);
    }
  };

  const ReasonCard = ({ reason }) => (
    <TouchableOpacity
      style={[
        styles.reasonCard,
        selectedReason === reason.id && styles.reasonCardSelected,
      ]}
      onPress={() => handleReasonSelect(reason.id)}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.reasonIcon,
          {
            backgroundColor:
              selectedReason === reason.id ? colors.primary : '#F0F0F0',
          },
        ]}
      >
        <Icon
          name={reason.icon}
          size={24}
          color={selectedReason === reason.id ? '#FFFFFF' : '#666'}
        />
      </View>

      <View style={styles.reasonContent}>
        <CustomText
          style={[
            styles.reasonTitle,
            selectedReason === reason.id && styles.reasonTitleSelected,
          ]}
        >
          {reason.reason}
        </CustomText>
        <CustomText style={styles.reasonDescription}>
          {reason.description}
        </CustomText>
      </View>

      <View
        style={[
          styles.checkbox,
          selectedReason === reason.id && styles.checkboxSelected,
        ]}
      >
        {selectedReason === reason.id && (
          <Icon name="checkmark" size={16} color={colors.primary} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <MainContainer backgroundColor="#FFFFFF">
        <View style={styles.container}>
          <CustomHeader
            navigation={navigation}
            title={t('trip.cancelRide.title')}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.warningBox}>
              <Icon
                name="information-circle"
                size={24}
                color={colors.primary}
              />
              <CustomText style={styles.warningText}>
                {t('trip.cancelRide.warningText')}
              </CustomText>
            </View>

            <View style={styles.instructionBox}>
              <CustomText style={styles.instructionTitle}>
                {t('trip.cancelRide.instructionTitle')}
              </CustomText>
              <CustomText style={styles.instructionText}>
                {t('trip.cancelRide.instructionText')}
              </CustomText>
            </View>

            <View style={styles.reasonsContainer}>
              {loading ? (
                <Loading />
              ) : (
                <>
                  {cancellationReasons &&
                    cancellationReasons.map(reason => (
                      <ReasonCard key={reason.id} reason={reason} />
                    ))}
                </>
              )}
            </View>

            {selectedReason === 8 && (
              <View style={styles.otherReasonContainer}>
                <CustomText style={styles.otherReasonLabel}>
                  {t('trip.cancelRide.otherReasonLabel')}
                </CustomText>
                <TextInput
                  style={styles.otherReasonInput}
                  placeholder={t('trip.cancelRide.otherReasonPlaceholder')}
                  placeholderTextColor="#CCC"
                  value={otherReason}
                  onChangeText={setOtherReason}
                  multiline
                  maxLength={200}
                  textAlignVertical="top"
                />
                <CustomText style={styles.charCount}>
                  {otherReason.length}/200
                </CustomText>
              </View>
            )}

            <View style={styles.policyBox}>
              <CustomText style={styles.policyTitle}>
                {t('trip.cancelRide.cancellationPolicy')}
              </CustomText>
              <View style={styles.policyItem}>
                <Icon name="checkmark-circle" size={16} color="#4CAF50" />
                <CustomText style={styles.policyText}>
                  {t('trip.cancelRide.freeCancellation')}
                </CustomText>
              </View>
              <View style={styles.policyItem}>
                <Icon name="close-circle" size={16} color="#FF6B6B" />
                <CustomText style={styles.policyText}>
                  {t('trip.cancelRide.cancellationFee')}
                </CustomText>
              </View>
            </View>

            <CustomButton
              title={
                isCancelling
                  ? t('trip.cancelRide.cancelling')
                  : t('trip.cancelRide.cancelRideButton')
              }
              onPress={handleCancelRide}
              loading={isCancelling}
              disabled={isCancelling}
              style={styles.cancelButton}
              textStyle={styles.cancelButtonText}
            />

            <TouchableOpacity
              style={styles.keepButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <CustomText style={styles.keepButtonText}>
                {t('trip.cancelRide.keepRide')}
              </CustomText>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </MainContainer>
    </KeyboardAvoidingView>
  );
};

export default CancelRide;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    gap: 10,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 16,
    fontWeight: '500',
  },
  instructionBox: {
    marginBottom: 20,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 6,
  },
  instructionText: {
    fontSize: 13,
    color: '#999',
  },
  reasonsContainer: {
    marginBottom: 20,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#F0F0F0',
  },
  reasonCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFF9F5',
  },
  reasonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reasonContent: {
    flex: 1,
  },
  reasonTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  reasonTitleSelected: {
    color: colors.primary,
  },
  reasonDescription: {
    fontSize: 12,
    color: '#999',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFF3E0',
  },
  otherReasonContainer: {
    backgroundColor: '#F8F8F8',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  otherReasonLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 10,
  },
  otherReasonInput: {
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#000',
    backgroundColor: '#FFFFFF',
    minHeight: 80,
    marginBottom: 6,
  },
  charCount: {
    fontSize: 11,
    color: '#999',
    textAlign: 'right',
  },
  policyBox: {
    backgroundColor: '#F8F8F8',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  policyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 10,
  },
  policyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  policyText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
    lineHeight: 16,
  },
  cancelButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  keepButton: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
  },
  keepButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});
