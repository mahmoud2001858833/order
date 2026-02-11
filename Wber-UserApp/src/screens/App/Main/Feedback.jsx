/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { MainContainer, CustomText, CustomButton, CustomHeader } from '../../../components';
import { useAppTranslation } from '../../../context';
import { colors } from '../../../assets/style/colors';

const Feedback = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [feedbackType, setFeedbackType] = useState('general');
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentCount, setAttachmentCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const feedbackTypes = [
    { id: 'general', label: t('app.feedback.generalFeedback'), icon: 'chatbubble' },
    { id: 'bug', label: t('app.feedback.reportBug'), icon: 'bug' },
    { id: 'feature', label: t('app.feedback.featureRequest'), icon: 'bulb' },
    { id: 'experience', label: t('app.feedback.experience'), icon: 'happy' },
  ];

  const handleRating = star => {
    setRating(star);
  };

  const handleAddAttachment = () => {
    setAttachmentCount(attachmentCount + 1);
    Alert.alert(t('app.feedback.attachmentAdded'));
  };

  const handleSubmitFeedback = () => {
    if (title.trim() === '' || description.trim() === '') {
      Alert.alert(t('app.feedback.incompleteTitle'), t('app.feedback.fillTitleDescription'));
      return;
    }

    setIsSubmitting(true);
    // Simulate submission
    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        t('app.feedback.thankYou'),
        t('app.feedback.feedbackSubmitted'),
        [
          {
            text: t('app.feedback.okButton'),
            onPress: () => {
              setTitle('');
              setDescription('');
              setRating(0);
              setAttachmentCount(0);
              setFeedbackType('general');
            },
          },
        ],
      );
    }, 1500);
  };

  const StarRating = () => (
    <View style={styles.ratingContainer}>
      {[1, 2, 3, 4, 5].map(star => (
        <TouchableOpacity
          key={star}
          onPress={() => handleRating(star)}
          activeOpacity={0.7}
        >
          <Icon
            name={star <= rating ? 'star' : 'star-outline'}
            size={32}
            color={star <= rating ? '#FFD700' : '#DDD'}
            style={styles.star}
          />
        </TouchableOpacity>
      ))}
    </View>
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
            title={t('app.feedback.title')}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.section}>
              <CustomText style={styles.sectionTitle}>
                {t('app.feedback.feedbackType')}
              </CustomText>
              <View style={styles.typeGrid}>
                {feedbackTypes.map(type => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.typeButton,
                      feedbackType === type.id && styles.typeButtonActive,
                    ]}
                    onPress={() => setFeedbackType(type.id)}
                    activeOpacity={0.7}
                  >
                    <Icon
                      name={type.icon}
                      size={24}
                      color={feedbackType === type.id ? colors.primary : colors.gray}
                    />
                    <CustomText
                      style={[
                        styles.typeButtonLabel,
                        feedbackType === type.id &&
                          styles.typeButtonLabelActive,
                      ]}
                    >
                      {type.label}
                    </CustomText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <CustomText style={styles.sectionTitle}>
                {t('app.feedback.rateExperience')}
              </CustomText>
              <StarRating />
            </View>

            <View style={styles.section}>
              <CustomText style={styles.sectionTitle}>
                {t('app.feedback.feedbackTitle')}
              </CustomText>
              <TextInput
                style={styles.titleInput}
                placeholder={t('app.feedback.feedbackTitlePlaceholder')}
                placeholderTextColor="#CCC"
                value={title}
                onChangeText={setTitle}
                maxLength={100}
              />
              <CustomText style={styles.charCount}>
                {title.length}/100
              </CustomText>
            </View>

            <View style={styles.section}>
              <CustomText style={styles.sectionTitle}>
                {t('app.feedback.tellUsMore')}
              </CustomText>
              <TextInput
                style={styles.descriptionInput}
                placeholder={t('app.feedback.tellUsMorePlaceholder')}
                placeholderTextColor="#CCC"
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={500}
                textAlignVertical="top"
              />
              <CustomText style={styles.charCount}>
                {description.length}/500
              </CustomText>
            </View>

            <View style={styles.infoBox}>
              <Icon name="information-circle" size={20} color={colors.primary} />
              <CustomText style={styles.infoText}>
                {t('app.feedback.infoMessage')}
              </CustomText>
            </View>

            <CustomButton
              title={isSubmitting ? t('app.feedback.submitting') : t('app.feedback.submitFeedback')}
              onPress={handleSubmitFeedback}
              loading={isSubmitting}
              disabled={isSubmitting}
              style={styles.submitButton}
              textStyle={styles.submitButtonText}
            />

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <CustomText style={styles.cancelButtonText}>{t('app.feedback.cancel')}</CustomText>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </MainContainer>
    </KeyboardAvoidingView>
  );
};

export default Feedback;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.bold,
    marginBottom: 12,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  typeButton: {
    width: '48%',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  typeButtonLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    marginTop: 6,
    textAlign: 'center',
  },
  typeButtonLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  star: {
    marginHorizontal: 4,
  },
  titleInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#000',
    backgroundColor: '#F8F8F8',
    marginBottom: 6,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#000',
    backgroundColor: '#F8F8F8',
    minHeight: 120,
    marginBottom: 6,
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    color: colors.primary,
    flex: 1,
    lineHeight: 18,
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});
