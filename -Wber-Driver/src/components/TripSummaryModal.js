import React from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { CustomText } from './CustomText';
import { CustomButton } from './CustomButton';
import { colors } from '../assets/style/colors';
import { scale, fontScale } from '../assets/style/ScreenSize';
import { useAppTranslation } from '../context/useTranslation';

const { width: screenWidth } = Dimensions.get('window');

export const TripSummaryModal = ({ visible, onClose, tripData = null }) => {
  const { t } = useAppTranslation();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(50)).current;

  console.log('tripData', tripData);

  const data = tripData;

    React.useEffect(() => {
      if (visible) {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        Animated.parallel([
          Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        <Animated.View
          style={[
            styles.modalContainer,
            {
              transform: [{ translateY: slideAnim }],
              opacity: fadeAnim,
            },
          ]}
        >
          <View style={styles.modalContent}>
            {/* Sender Information */}
            <View style={styles.senderSection}>
              <View style={styles.senderDetails}>
                <CustomText style={styles.senderName}>
                  {data?.user.name}
                </CustomText>
                <CustomText style={styles.senderEmail}>
                  {data?.user.phone}
                </CustomText>
              </View>
            </View>

            {/* Trip Details */}
            <View style={styles.tripDetailsSection}>
              <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>
                  {t('components.tripSummaryModal.pickupLocation')}
                </CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.trip?.pickup_name}
                </CustomText>
              </View>

              <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>
                  {t('components.tripSummaryModal.deliveryDestination')}
                </CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.trip?.dropoff_name}
                </CustomText>
              </View>

              {/* <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>
                  Time Estimated:
                </CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.trip?.final_fare !== '0.00'
                    ? data?.trip?.final_fare
                    : data?.trip?.estimated_fare + ' ' + t('common.currency')}
                </CustomText>
              </View> */}

              {/* <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>Distance:</CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.distance}
                </CustomText>
              </View> */}

              <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>
                  {t('components.tripSummaryModal.paymentMethod')}
                </CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.trip?.payment_method}
                </CustomText>
              </View>

              {/* <View style={styles.detailRow}>
                <CustomText style={styles.detailLabel}>Discount:</CustomText>
                <CustomText style={styles.detailValue}>
                  {data?.discount_amount}
                </CustomText>
              </View> */}

              <View style={[styles.detailRow, styles.totalRow]}>
                <CustomText style={styles.totalLabel}>{t('components.tripSummaryModal.totalAmount')}</CustomText>
                <CustomText style={styles.totalValue}>
                  {data?.trip?.final_fare !== '0.00'
                    ? data?.trip?.final_fare
                    : data?.trip?.estimated_fare + ' ' + t('common.currency')}
                </CustomText>
              </View>
            </View>

            {/* Close Button */}
            <CustomButton
              title={t('components.tripSummaryModal.close')}
              onPress={onClose}
              style={styles.closeButton}
              textStyle={styles.closeButtonText}
            />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    width: screenWidth * 0.9,
    maxWidth: scale(400),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalContent: {
    padding: scale(25),
  },
  senderSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(25),
  },
  avatarContainer: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(15),
    borderWidth: scale(2),
    borderColor: '#000',
  },
  avatarText: {
    fontSize: fontScale(24),
    color: '#FFFFFF',
  },
  senderDetails: {
    flex: 1,
  },
  senderName: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
    marginBottom: scale(2),
  },
  senderEmail: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
  },
  tripDetailsSection: {
    marginBottom: scale(25),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: scale(12),
  },
  detailLabel: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#333',
    flex: 1,
  },
  detailValue: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
    flex: 1,
    textAlign: 'right',
  },
  totalRow: {
    borderTopWidth: scale(1),
    borderTopColor: '#E0E0E0',
    paddingTop: scale(12),
    marginTop: scale(8),
  },
  totalLabel: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
  },
  totalValue: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
  },
  closeButton: {
    backgroundColor: '#000000',
    borderRadius: scale(15),
    paddingVertical: scale(15),
  },
  closeButtonText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#FFFFFF',
  },
});

export default TripSummaryModal;
