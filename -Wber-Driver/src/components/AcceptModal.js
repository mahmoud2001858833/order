import React from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { CustomText } from './CustomText';
import { scale, fontScale } from '../assets/style/ScreenSize';
import { colors } from '../assets/style/colors';
import { CustomButton } from './CustomButton';
import { useAppTranslation } from '../context/useTranslation';

const { width: screenWidth } = Dimensions.get('window');

export const AcceptModal = ({
  visible,
  onClose,
  onSubmit,
  loading = false,
  tripData = {},
}) => {
  const { t } = useAppTranslation();
  const userName =
    tripData?.userName ??
    tripData?.trip?.user?.name ??
    tripData?.trip?.user_name ??
    '-';
  const pickupLocation =
    tripData?.pickupLocation ??
    tripData?.pickupName ??
    tripData?.trip?.pickup_name ??
    '-';
  const pickupFloor =
    tripData?.pickupFloor ?? tripData?.trip?.pickup_floor ?? null;
  const deliveryDestination =
    tripData?.deliveryDestination ??
    tripData?.dropoffName ??
    tripData?.trip?.dropoff_name ??
    '-';
  
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent={false}
      hardwareAccelerated={false}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.header}>
              <CustomText style={styles.title}>
                {t('components.acceptModal.title')}
              </CustomText>
            </View>

            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <CustomText style={styles.label}>{t('components.acceptModal.nameOfUser')}</CustomText>
                <CustomText style={styles.value}>
                  {userName}
                </CustomText>
              </View>

              <View style={styles.infoRow}>
                <CustomText style={styles.label}>{t('components.acceptModal.pickupLocation')}</CustomText>
                <CustomText style={styles.value}>
                  {pickupLocation}
                </CustomText>
                {pickupFloor ? (
                  <CustomText style={styles.valueIndented}>
                    {pickupFloor}
                  </CustomText>
                ) : null}
              </View>

              <View style={styles.infoRow}>
                <CustomText style={styles.label}>
                  {t('components.acceptModal.deliveryDestination')}
                </CustomText>
                <CustomText style={styles.value}>
                  {deliveryDestination}
                </CustomText>
              </View>
              <View style={styles.infoRow}>
                <CustomText style={styles.label}>
                  {t('components.acceptModal.estimatedFare')}
                </CustomText>
                <CustomText style={styles.value}>
                  {tripData?.estimatedFare} {t('common.currency')}
                </CustomText>
              </View>
              <View style={styles.infoRow}>
                <CustomText style={styles.label}>
                  {t('components.acceptModal.distance')}
                </CustomText>
                <CustomText style={styles.value}>
                  {tripData?.distance}
                </CustomText>
              </View>
            </View>

            <View style={styles.controlButtons}>
              <CustomButton
                title={t('components.customButton.accept')}
                onPress={onSubmit}
                style={styles.acceptButton}
                textStyle={styles.controlButtonText}
                variant="primary"
                loading={loading}
              />
              <CustomButton
                title={t('components.customButton.reject')}
                onPress={onClose}
                style={styles.rejectButton}
                textStyle={styles.controlButtonText}
                variant="primary"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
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
    width: screenWidth * 0.85,
    maxWidth: scale(350),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(25),
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalContent: {
    padding: scale(25),
  },
  header: {
    marginBottom: scale(25),
  },
  title: {
    fontSize: fontScale(22),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
    textAlign: 'left',
  },
  infoSection: {
    marginBottom: scale(30),
  },
  infoRow: {
    marginBottom: scale(15),
  },
  label: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
    marginBottom: scale(3),
  },
  value: {
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Regular',
    color: '#000000',
    lineHeight: scale(20),
  },
  valueIndented: {
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-Regular',
    color: '#000000',
    marginLeft: scale(10),
    lineHeight: scale(20),
  },
  sliderContainer: {
    width: '100%',
    height: scale(50),
    borderRadius: scale(25),
    justifyContent: 'space-between',
    alignItems: 'center',
    flexDirection: 'row',
    gap: scale(10),
  },
  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: scale(10),
    width: '100%',
  },
  acceptButton: {
    backgroundColor: colors.primary,
    width: '50%',
  },
  rejectButton: {
    backgroundColor: '#000000',
    width: '50%',
  },
  controlButtonText: {
    fontSize: fontScale(14),
  },
});

export default AcceptModal;
