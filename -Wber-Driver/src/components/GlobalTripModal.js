import React, { useState } from 'react';
import { useAppTranslation, useTripModal } from '../context';
import { AcceptTrip } from '../hook/api';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { storeJsonData } from '../assets/Storage/storage';
import { AcceptModal } from './AcceptModal';

export const GlobalTripModal = () => {
  const { isModalVisible, tripData, hideTripModal } = useTripModal();
  const navigation = useNavigation();
  const { t } = useAppTranslation();
  // const [loading, setLoading] = useState(false);

  console.log('GlobalTripModal render:', { isModalVisible, tripData: !!tripData });

  const handleAccept = async (tripId) => {
    try {
      // setLoading(true);
      console.log('Accepting trip:', tripId);
      console.log('Trip data passed:', tripData);
      
      // Validate tripId
      if (!tripId) {
        console.log('Trip ID is missing');
        throw new Error('Trip ID is required');
      }
      
      console.log('About to call AcceptTrip API with ID:', tripId);
      const response = await AcceptTrip(tripId);
      console.log('Trip accepted successfully:', response);
      console.log('Response type:', typeof response);
      
      // Store the tripId for navigation and status tracking
      await storeJsonData('tripId', tripId);
      
      Toast.show({
        type: 'success',
        text1: t('Trip Accepted'),
        text2: 'You have successfully accepted the trip',
      });
      
      hideTripModal();
      navigation.navigate('TripDetails', { tripId });
    } catch (error) {
      console.log('Error accepting trip:', error);
      
      let errorMessage = t('failed_to_accept_the_trip');
      
      // Handle specific error cases
      if (error?.includes('Trip is no longer available to accept')) {
        errorMessage = t('trip_not_found');
        hideTripModal();
      }
      
      Toast.show({
        type: 'error',
        text1: t('Error'),
        text2: errorMessage,
      });
    } finally {
      // setLoading(false);
    }
  };

  const handleDecline = async () => {
    try {
      console.log('Declining trip:', tripData.tripId);
      // Uncomment when decline API is ready
      // const response = await CancelTrip(tripData.tripId);
      // console.log('Trip declined successfully:', response);
      
      Toast.show({
        type: 'info',
        text1: t('Trip Declined'),
        text2: t('You have declined the trip'),
      });
      
      hideTripModal();
    } catch (error) {
      console.log('Error declining trip:', error);
      Toast.show({
        type: 'error',
        text1: t('Error'),
        text2: t('failed_to_decline_the_trip'),
      });
    }
  };

  // Only render if we have trip data and modal should be visible
  if (!tripData || !isModalVisible) return null;

  return (
    <AcceptModal
      visible={isModalVisible}
      onClose={hideTripModal}
      onSubmit={() => handleAccept(tripData.tripId)}
      tripData={tripData}
      // loading={loading}
    />
  );
};
