import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomText, CustomButton } from './index';
import { colors } from '../assets/style/colors';
import { useAppTranslation } from '../context/useTranslation';
import { Rating } from '../hook/api';

const DriverRatingModal = ({ isVisible, onClose, driverData }) => {
  const { t } = useAppTranslation();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const handleStarPress = starIndex => {
    setRating(starIndex + 1);
  };

  const handleSubmit = async () => {
    try {
      await Rating(driverData?.tripId, rating, comment);
      Alert.alert(t('trip.rating.success'));
      onClose();
    } catch (error) {
      console.log('error Rating', error);
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 0; i < 5; i++) {
      stars.push(
        <TouchableOpacity
          key={i}
          onPress={() => handleStarPress(i)}
          style={styles.starButton}
        >
          <Icon
            name={i < rating ? 'star' : 'star-outline'}
            size={40}
            color={i < rating ? '#FFD700' : '#E0E0E0'}
          />
        </TouchableOpacity>,
      );
    }
    return stars;
  };

  console.log('driverData', driverData);

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
            <CustomText variant="h2" style={styles.title}>
              {t('trip.rating.title')}
            </CustomText>
            <CustomText variant="body" style={styles.subtitle}>
              {t('trip.rating.subtitle', {
                driverName: driverData?.driverName || 'Driver',
              })}
            </CustomText>
          </View>

          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Driver Info */}
            <View style={styles.driverSection}>
              <CustomText variant="h3" style={styles.sectionTitle}>
                {t('trip.rating.driverInfo')}
              </CustomText>
              <View style={styles.driverCard}>
                <CustomText variant="body" style={styles.driverName}>
                  {driverData?.driverName || 'Unknown Driver'}
                </CustomText>
                <CustomText variant="caption" style={styles.vehicleInfo}>
                  {driverData?.vehicleInfo || 'Unknown Vehicle'}
                </CustomText>
              </View>
            </View>

            {/* Star Rating */}
            <View style={styles.ratingSection}>
              <CustomText variant="h3" style={styles.sectionTitle}>
                {t('trip.rating.rateExperience')}
              </CustomText>
              <View style={styles.starsContainer}>{renderStars()}</View>
              <CustomText variant="caption" style={styles.ratingText}>
                {rating === 1 && t('trip.rating.ratings.poor')}
                {rating === 2 && t('trip.rating.ratings.fair')}
                {rating === 3 && t('trip.rating.ratings.good')}
                {rating === 4 && t('trip.rating.ratings.veryGood')}
                {rating === 5 && t('trip.rating.ratings.excellent')}
              </CustomText>
            </View>

            {/* Comment */}
            <View style={styles.commentSection}>
              <CustomText variant="h3" style={styles.sectionTitle}>
                {t('trip.rating.addComment')}
              </CustomText>
              <TextInput
                style={styles.commentInput}
                placeholder={t('trip.rating.commentPlaceholder')}
                placeholderTextColor="#999"
                value={comment}
                onChangeText={setComment}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <CustomButton
              title={t('trip.rating.submit')}
              onPress={handleSubmit}
              variant="primary"
              disabled={rating === 0}
              style={styles.submitButton}
            />
            <CustomButton
              title={t('trip.rating.skip')}
              onPress={onClose}
              variant="secondary"
              style={styles.skipButton}
            />
          </View>
        </View>
      </View>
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
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '90%',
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
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 5,
    color: colors.bold,
  },
  subtitle: {
    textAlign: 'center',
    color: '#666',
  },
  content: {
    paddingHorizontal: 20,
    maxHeight: '70%',
  },
  driverSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 10,
    color: colors.bold,
  },
  driverCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 15,
  },
  driverName: {
    marginBottom: 5,
    color: colors.bold,
  },
  vehicleInfo: {
    color: '#666',
  },
  ratingSection: {
    marginBottom: 20,
    alignItems: 'center',
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
  },
  starButton: {
    marginHorizontal: 5,
  },
  ratingText: {
    color: '#666',
    textAlign: 'center',
  },
  tagsSection: {
    marginBottom: 20,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagButton: {
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  tagButtonSelected: {
    backgroundColor: colors.secondary,
    borderColor: colors.primary,
  },
  tagText: {
    fontSize: 14,
    color: '#666',
  },
  tagTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
  commentSection: {
    marginBottom: 20,
  },
  commentInput: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    fontFamily: 'BalooBhai2-Regular',
    color: colors.bold,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 100,
  },
  actions: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 10,
  },
  submitButton: {
    marginBottom: 5,
  },
  skipButton: {
    backgroundColor: '#E0E0E0',
  },
});

export default DriverRatingModal;
