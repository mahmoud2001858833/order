/* eslint-disable react-native/no-inline-styles */
import { CommonActions, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { ImageBackground } from 'react-native';
import { getStoreJsonData } from '../assets/Storage/storage';
import useTripStatus from '../assets/constants/Firebase/TripListener';

export default function Splash() {
  const navigation = useNavigation();
  const [isAuth, setIsAuth] = useState(false);

  const [tripId, setTripId] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const status = useTripStatus(tripId);

  useEffect(() => {
    const data = async () => {
      const auth = await getStoreJsonData('is_Auth');
      setIsAuth(auth);
    };
    data();
  });

  useEffect(() => {
    const getTripId = async () => {
      const tripID = await getStoreJsonData('tripId');
      const paymentMethod = await getStoreJsonData('paymentMethod');
      console.log('tripId in Home', tripID);
      setTripId(tripID);
      setSelectedPaymentMethod(paymentMethod);

      // Set sample cards if no saved cards exist
    };
    getTripId();
  }, []);

  const navigateBasedOnStatus = useCallback(async () => {
    console.log('navigateBasedOnStatus called with status:', status);
    if (status && status !== 'completed' && status !== 'cancelled' && tripId) {
      if (status === 'pending') {
        navigation.navigate('AppN', {
          screen: 'Searching',
          params: {
            tripId,
            paymentMethod: selectedPaymentMethod,
          },
        });
      } else if (status === 'accepted') {
        navigation.navigate('AppN', {
          screen: 'RideTracking',
          params: {
            tripId,
            paymentMethod: selectedPaymentMethod,
          },
        });
      } else if (status === 'in_progress') {
        navigation.navigate('AppN', {
          screen: 'TrackingTrip',
          params: {
            tripId,
            paymentMethod: selectedPaymentMethod,
          },
        });
      }
    }
  }, [status, tripId, selectedPaymentMethod, navigation]);

  useEffect(() => {
    if (status && status !== 'completed' && status !== 'cancelled' && tripId) {
      console.log('Status changed, calling navigateBasedOnStatus:', status);
      navigateBasedOnStatus();
    }
  }, [status, tripId, navigateBasedOnStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAuth) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'AppN' }],
          }),
        );
      } else {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'AuthN' }],
          }),
        );
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isAuth, navigation]);

  return (
    <ImageBackground
      source={require('../assets/images/splash.png')}
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    />
  );
}
