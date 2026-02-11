/* eslint-disable react-native/no-inline-styles */
import { CommonActions, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { ImageBackground } from 'react-native';
import { getStoreJsonData } from '../assets/Storage/storage';
import useTripStatus from '../assets/Firebase/TripListener';
import { Status } from '../hook/api';

export default function Splash() {
  const navigation = useNavigation();
  const [isAuth, setIsAuth] = useState(false);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [userStatus, setUserStatus] = useState(false);
  const [notFetched, setNotFetched] = useState(false);

  const [tripId, setTripId] = useState(null);
  const status = useTripStatus(tripId);

  const getUserStatus = async () => {
    try {
      const response = await Status();
      console.log('response in Splash', response);
      setUserStatus(response?.is_driver_verified);
    } catch (error) {
      console.log('error in Splash', error);
      setNotFetched(true);
    }
  };

  useEffect(() => {
    const data = async () => {
      const auth = await getStoreJsonData('is_Auth');
      setIsAuth(auth);
    };
    data();
    getUserStatus();
  }, []);

  useEffect(() => {
    const getTripId = async () => {
      const tripID = await getStoreJsonData('tripId');
      console.log('tripId in Home', tripID);
      setTripId(tripID);
    };
    getTripId();
  }, []);

  const navigateBasedOnStatus = useCallback(() => {
    if (hasNavigated) return; // Prevent multiple navigations

    console.log('navigateBasedOnStatus called with status:', status);
    if (status && status !== 'completed' && status !== 'cancelled' && tripId) {
      setHasNavigated(true);
      if (status === 'accepted') {
        navigation.navigate('AppN', {
          screen: 'TripDetails',
          params: {
            tripId,
          },
        });
      } else if (status === 'in_progress') {
        navigation.navigate('AppN', {
          screen: 'ActiveTrip',
          params: {
            tripId,
          },
        });
      }
    }
  }, [navigation, status, tripId, hasNavigated]);

  useEffect(() => {
    if (hasNavigated) return;

    if (status && status !== 'completed' && status !== 'cancelled' && tripId) {
      navigateBasedOnStatus();
      return undefined;
    }

    const timer = setTimeout(() => {
      if (hasNavigated) return;

      setHasNavigated(true);
      if (isAuth) {
        if (userStatus && !notFetched) {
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
              routes: [{ name: 'PendingApproval' }],
            }),
          )
        }
      } else {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'AuthN' }],
          }),
        );
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [isAuth, navigation, navigateBasedOnStatus, status, tripId, hasNavigated, userStatus, notFetched]);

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
