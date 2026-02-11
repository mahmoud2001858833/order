import React, { useState } from 'react';
import { View, StyleSheet, Modal, Image, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomText, CustomButton, DriverRatingModal } from './index';
import { colors } from '../assets/style/colors';
import { useAppTranslation } from '../context/useTranslation';
import { CommonActions, useNavigation } from '@react-navigation/native';

const TripSuccessModal = ({ isVisible, onClose, tripData }) => {
  const { t } = useAppTranslation();

  const navigation = useNavigation();
  const [showRatingModal, setShowRatingModal] = useState(false);

  const handleRateDriver = () => {
    setShowRatingModal(true);
  };

  const formatTime = seconds => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const renderStars = rating => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Icon key={`full-${i}`} name="star" size={16} color="#FFD700" />,
      );
    }

    if (hasHalfStar) {
      stars.push(
        <Icon key="half" name="star-half" size={16} color="#FFD700" />,
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <Icon
          key={`empty-${i}`}
          name="star-outline"
          size={16}
          color="#FFD700"
        />,
      );
    }

    return stars;
  };

  return (
    <>
      <Modal
        visible={isVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <View style={styles.header}>
              <View style={styles.successIcon}>
                <Icon name="checkmark-circle" size={60} color="#4CAF50" />
              </View>
              <CustomText variant="h2" style={styles.title}>
                {t('trip.success.title')}
              </CustomText>
              <CustomText variant="body" style={styles.subtitle}>
                {t('trip.success.subtitle')}
              </CustomText>
            </View>

            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <CustomText variant="h3" style={styles.sectionTitle}>
                  {t('trip.success.tripSummary')}
                </CustomText>

                <View style={styles.tripInfo}>
                  <View style={styles.infoRow}>
                    <Icon name="location" size={20} color={colors.primary} />
                    <View style={styles.infoContent}>
                      <CustomText variant="caption" style={styles.infoLabel}>
                        {t('trip.success.pickup')}
                      </CustomText>
                      <CustomText variant="body" style={styles.infoValue}>
                        {tripData?.pickup || 'Downtown Amman'}
                      </CustomText>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Icon name="flag" size={20} color={colors.primary} />
                    <View style={styles.infoContent}>
                      <CustomText variant="caption" style={styles.infoLabel}>
                        {t('trip.success.destination')}
                      </CustomText>
                      <CustomText variant="body" style={styles.infoValue}>
                        {tripData?.destination || 'City Mall, Amman'}
                      </CustomText>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Icon name="time" size={20} color={colors.primary} />
                    <View style={styles.infoContent}>
                      <CustomText variant="caption" style={styles.infoLabel}>
                        {t('trip.success.duration')}
                      </CustomText>
                      <CustomText variant="body" style={styles.infoValue}>
                        {formatTime(tripData?.duration || 180)}
                      </CustomText>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Icon name="card" size={20} color={colors.primary} />
                    <View style={styles.infoContent}>
                      <CustomText variant="caption" style={styles.infoLabel}>
                        {t('trip.success.paymentMethod')}
                      </CustomText>
                      <CustomText variant="body" style={styles.infoValue}>
                        {tripData?.paymentMethod || 'Cash'}
                      </CustomText>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <CustomText variant="h3" style={styles.sectionTitle}>
                  {t('trip.success.driverInfo')}
                </CustomText>

                <View style={styles.driverCard}>
                  <Image
                    source={{
                      uri:
                        tripData?.driverImage ||
                        'https://via.placeholder.com/60',
                    }}
                    style={styles.driverImage}
                  />
                  <View style={styles.driverDetails}>
                    <CustomText variant="h3" style={styles.driverName}>
                      {tripData?.driverName || 'Unknown Driver'}
                    </CustomText>
                    <View style={styles.ratingContainer}>
                      {renderStars(tripData?.driverRating || 0.0)}
                      <CustomText variant="caption" style={styles.ratingText}>
                        {tripData?.driverRating?.toFixed(1) || '0.0'}
                      </CustomText>
                    </View>
                    <CustomText variant="caption" style={styles.vehicleInfo}>
                      {tripData?.vehicleInfo || 'Unknown Vehicle'}
                    </CustomText>
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <CustomText variant="h3" style={styles.sectionTitle}>
                  {t('trip.success.fareSummary')}
                </CustomText>

                <View style={styles.fareCard}>
                  <View style={styles.fareRow}>
                    <CustomText variant="h3" style={styles.totalLabel}>
                      {t('trip.success.total')}
                    </CustomText>
                    <CustomText variant="h3" style={styles.totalAmount}>
                      ${tripData?.totalFare || 'Unknown Amount'}
                    </CustomText>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.actions}>
              <CustomButton
                title={t('trip.success.rateDriver')}
                onPress={handleRateDriver}
                variant="primary"
                style={styles.rateButton}
              />
              <CustomButton
                title={t('trip.success.done')}
                onPress={onClose}
                variant="secondary"
                style={styles.doneButton}
              />
            </View>
          </View>
        </View>
      </Modal>
      <DriverRatingModal
        isVisible={showRatingModal}
        onClose={() =>
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'MainDrawer' }],
            }),
          )
        }
        driverData={tripData}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '85%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  successIcon: {
    marginBottom: 10,
  },
  title: {
    textAlign: 'center',
    marginBottom: 5,
    color: '#4CAF50',
  },
  subtitle: {
    textAlign: 'center',
    color: '#666',
  },
  content: {
    paddingHorizontal: 20,
    maxHeight: '60%',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 15,
    color: colors.bold,
  },
  tripInfo: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoContent: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    color: colors.bold,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 15,
  },
  driverImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    marginBottom: 5,
    color: colors.bold,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  ratingText: {
    marginLeft: 8,
    color: '#666',
  },
  vehicleInfo: {
    color: '#666',
  },
  fareCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 15,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 10,
  },
  totalLabel: {
    color: colors.bold,
  },
  totalAmount: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  actions: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 10,
  },
  rateButton: {
    marginBottom: 5,
  },
  doneButton: {
    backgroundColor: '#E0E0E0',
  },
});

export default TripSuccessModal;
