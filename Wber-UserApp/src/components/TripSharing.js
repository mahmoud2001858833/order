import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Linking,
  Share,
  Clipboard,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomText, CustomButton } from './index';
import { useAppTranslation } from '../context/useTranslation';

const TripSharing = ({ 
  tripData, 
  isVisible, 
  onClose,
  style 
}) => {
  const { t } = useAppTranslation();
  const [sharing, setSharing] = useState(false);


  const trip = { ...tripData };

  const generateShareMessage = () => {
    return t('trip.shareTrip.shareMessage', {
      pickup: trip.pickup,
      destination: trip.destination,
      fare: trip.fare,
      driverName: trip.driverName,
      driverPhone: trip.driverPhone,
      vehicleInfo: trip.vehicleInfo,
      eta: trip.eta,
      tripId: trip.tripId,
    });
  };

  const handleShareViaWhatsApp = async () => {
    try {
      setSharing(true);
      const message = generateShareMessage();
      const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
      
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
        Alert.alert(t('trip.shareTrip.shareSuccess'));
      } else {
        Alert.alert(t('trip.shareTrip.shareError'), 'WhatsApp is not installed');
      }
    } catch (error) {
      Alert.alert(t('trip.shareTrip.shareError'), error.message);
    } finally {
      setSharing(false);
    }
  };

  const handleShareViaSMS = async () => {
    try {
      setSharing(true);
      const message = generateShareMessage();
      const url = `sms:?body=${encodeURIComponent(message)}`;
      
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
        Alert.alert(t('trip.shareTrip.shareSuccess'));
      } else {
        Alert.alert(t('trip.shareTrip.shareError'), 'SMS is not available');
      }
    } catch (error) {
      Alert.alert(t('trip.shareTrip.shareError'), error.message);
    } finally {
      setSharing(false);
    }
  };

  const handleShareViaEmail = async () => {
    try {
      setSharing(true);
      const message = generateShareMessage();
      const subject = t('trip.shareTrip.title');
      const url = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
        Alert.alert(t('trip.shareTrip.shareSuccess'));
      } else {
        Alert.alert(t('trip.shareTrip.shareError'), 'Email is not configured');
      }
    } catch (error) {
      Alert.alert(t('trip.shareTrip.shareError'), error.message);
    } finally {
      setSharing(false);
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      const message = generateShareMessage();
      await Clipboard.setString(message);
      Alert.alert(t('trip.shareTrip.copiedToClipboard'));
    } catch (error) {
      Alert.alert(t('trip.shareTrip.shareError'), error.message);
    }
  };

  const handleNativeShare = async () => {
    try {
      setSharing(true);
      const message = generateShareMessage();
      const result = await Share.share({
        message: message,
        title: t('trip.shareTrip.title'),
      });
      
      if (result.action === Share.sharedAction) {
        Alert.alert(t('trip.shareTrip.shareSuccess'));
      }
    } catch (error) {
      Alert.alert(t('trip.shareTrip.shareError'), error.message);
    } finally {
      setSharing(false);
    }
  };

  const shareOptions = [
    {
      id: 'whatsapp',
      title: t('trip.shareTrip.shareOptions.whatsapp'),
      icon: 'logo-whatsapp',
      color: '#25D366',
      onPress: handleShareViaWhatsApp,
    },
    {
      id: 'sms',
      title: t('trip.shareTrip.shareOptions.sms'),
      icon: 'chatbubble',
      color: '#007AFF',
      onPress: handleShareViaSMS,
    },
    {
      id: 'email',
      title: t('trip.shareTrip.shareOptions.email'),
      icon: 'mail',
      color: '#FF6B35',
      onPress: handleShareViaEmail,
    },
    {
      id: 'copy',
      title: t('trip.shareTrip.shareOptions.copyLink'),
      icon: 'copy',
      color: '#8E8E93',
      onPress: handleCopyToClipboard,
    },
    {
      id: 'more',
      title: t('trip.shareTrip.shareOptions.more'),
      icon: 'ellipsis-horizontal',
      color: '#8E8E93',
      onPress: handleNativeShare,
    },
  ];

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <ScrollView style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <CustomText variant="h3" style={styles.title}>
              {t('trip.shareTrip.title')}
            </CustomText>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Trip Details */}
          <View style={styles.tripDetailsContainer}>
            <CustomText style={styles.sectionTitle}>
              {t('trip.shareTrip.tripDetails')}
            </CustomText>
            
            <View style={styles.detailRow}>
              <Icon name="location" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.pickupLocation')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.pickup}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="flag" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.destinationLocation')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.destination}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="cash" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.estimatedFare')}:
              </CustomText>
              <CustomText style={styles.detailValue}>${trip.fare}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="person" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.driverName')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.driverName}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="call" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.driverPhone')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.driverPhone}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="car" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.vehicleInfo')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.vehicleInfo}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="time" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.eta')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.eta}</CustomText>
            </View>

            <View style={styles.detailRow}>
              <Icon name="receipt" size={16} color="#FF6B35" />
              <CustomText style={styles.detailLabel}>
                {t('trip.shareTrip.tripId')}:
              </CustomText>
              <CustomText style={styles.detailValue}>{trip.tripId}</CustomText>
            </View>
          </View>

          {/* Share Options */}
          <View style={styles.shareOptionsContainer}>
            <CustomText style={styles.sectionTitle}>
              {t('trip.shareTrip.shareVia')}
            </CustomText>
            
            <View style={styles.shareOptionsGrid}>
              {shareOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[styles.shareOption, { borderColor: option.color }]}
                  onPress={option.onPress}
                  disabled={sharing}
                  activeOpacity={0.7}
                >
                  <Icon name={option.icon} size={24} color={option.color} />
                  <CustomText style={[styles.shareOptionText, { color: option.color }]}>
                    {option.title}
                  </CustomText>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Close Button */}
          <CustomButton
            title={t('trip.cancelRide.okButton')}
            onPress={onClose}
            style={styles.closeButtonStyle}
            textStyle={styles.closeButtonText}
          />
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  title: {
    fontSize: 20,
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#000',
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tripDetailsContainer: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#000',
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: 'BalooBhai2-Medium',
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: 'BalooBhai2-Medium',
    color: '#000',
    flex: 2,
    textAlign: 'right',
  },
  shareOptionsContainer: {
    marginBottom: 25,
  },
  shareOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  shareOption: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
  },
  shareOptionText: {
    fontSize: 12,
    fontFamily: 'BalooBhai2-Medium',
    marginTop: 8,
    textAlign: 'center',
  },
  closeButtonStyle: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingVertical: 14,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'BalooBhai2-SemiBold',
  },
});

export default TripSharing;
