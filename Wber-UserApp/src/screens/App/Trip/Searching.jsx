/* eslint-disable react-native/no-inline-styles */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, Image, Alert } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomButton, CustomText } from '../../../components';
import { colors } from '../../../assets/style/colors';
import LottieView from 'lottie-react-native';
import { useAppTranslation } from '../../../context/useTranslation';
import { cancelTrip, getNearbyDriers, getTripData, resendTrip } from '../../../hook/api';
import useTripStatus from '../../../assets/constants/Firebase/TripListener';
import { CommonActions, useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { locationHelper } from '../../../assets/constants';
import messaging from '@react-native-firebase/messaging';
import { getStoreJsonData } from '../../../assets/Storage/storage';

const Searching = ({ route }) => {
  console.log('🚀 Searching component loaded');
  const {t} = useAppTranslation();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const mapRef = useRef(null);

  const {tripId, paymentMethod, autoCancelAt: autoCancelAtParam} = route.params || {};
  console.log('🚀 Searching tripId:', tripId);
  const status = useTripStatus(tripId);

  const { location: liveLocation } = locationHelper();
  const [location, setLocation] = useState(null);
  const [tripdata, settripdata] = useState(null);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [mapKey, setMapKey] = useState(0);
  const [mapRegion, setMapRegion] = useState(null);

  const hasNavigated = useRef(false);
  const intervalRef = useRef(null);

  const assignedRef = useRef(false);
  const resendTripCalledRef = useRef(false);

  const autoCancelRef = useRef(null);

  if (autoCancelRef.current === null) {
    autoCancelRef.current =
      typeof autoCancelAtParam === 'number'
        ? autoCancelAtParam
        : Date.now() + 60000; // 60 seconds (1 minute)
  }

  const autoCancelAt = autoCancelRef.current;

  useEffect(() => {
    const loadLocation = async () => {
      try {
        const storedLocation = await getStoreJsonData('tripLocation');
        if (storedLocation?.lat && storedLocation?.lng) {
          setLocation(storedLocation);
          setMapRegion({
            latitude: storedLocation.lat,
            longitude: storedLocation.lng,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          });
        } else if (liveLocation?.latitude && liveLocation?.longitude) {
          const fallbackLocation = {
            lat: liveLocation.latitude,
            lng: liveLocation.longitude,
          };
          setLocation(fallbackLocation);
          setMapRegion({
            latitude: fallbackLocation.lat,
            longitude: fallbackLocation.lng,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          });
        }
      } catch (error) {
        if (__DEV__) {
          console.log('Error loading tripLocation:', error);
        }
      }
    };

    loadLocation();
  }, [liveLocation]);

  useEffect(() => {
    if (!location && liveLocation?.latitude && liveLocation?.longitude) {
      const current = {
        lat: liveLocation.latitude,
        lng: liveLocation.longitude,
      };
      setLocation(current);
      setMapRegion({
        latitude: current.lat,
        longitude: current.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, [liveLocation, location]);

  useEffect(() => {
    if (!location) return;

    const fetchDrivers = async () => {
      try {
        const response = await getNearbyDriers(location);
        if (response && response.status && response.drivers) {
          setNearbyDrivers(response.drivers);
        }
      } catch (error) {
        if (__DEV__) console.log('handle error getNearbyDriers', error);
      }
    };

    fetchDrivers();
    if (status !== 'accepted') {
      intervalRef.current = setInterval(fetchDrivers, 10000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [location, status]);

  useEffect(() => {
    if (hasNavigated.current) return;

    if (status === 'accepted') {
      assignedRef.current = true; 
      hasNavigated.current = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
     navigation.reset({
      index: 0,
      routes: [{name: 'RideTracking', params: {tripId, paymentMethod}}],
    });

    }
  }, [status, navigation, paymentMethod, tripId]);

  // Call resendTrip after 15 seconds (only once and only if trip not accepted)
  useEffect(() => {
    if (!isFocused || !tripId || resendTripCalledRef.current) return;
    if (status === 'accepted' || assignedRef.current) return;

    const timer = setTimeout(async () => {
      if (assignedRef.current || status === 'accepted') return;
      
      resendTripCalledRef.current = true;
      try {
        await resendTrip();
        if (__DEV__) {
          console.log('✅ resendTrip called successfully after 15 seconds');
        }
      } catch (error) {
        if (__DEV__) {
          console.log('Error calling resendTrip:', error);
        }
      }
    }, 15000); // 15 seconds

    return () => clearTimeout(timer);
  }, [isFocused, tripId, status]);

  useEffect(() => {
    if (!isFocused || !tripId) return;

    const remaining = Math.max(0, autoCancelAt - Date.now());
    const timer = setTimeout(async () => {
      if (assignedRef.current) return; 

      try {
        await cancelTrip(tripId, 7, t('searching.noDrivers'));
        Alert.alert(
          t('searching.sorry'), 
          t('searching.noDrivers')
        );
      } catch (e) {
        Alert.alert(
          t('common.error'), 
          t('errors.tryAgain')
        );
      } finally {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{name: 'MainDrawer'}],
          }),
        );
      }
    }, remaining);

    return () => clearTimeout(timer);
  }, [isFocused, tripId, autoCancelAt, navigation, t]);

  useFocusEffect(
    useCallback(() => {
      const getTrip = async () => {
        try {
          const response = await getTripData(tripId);
          settripdata(response);
        } catch (error) {
          if (__DEV__) console.log('error', error);
        }
      };

      getTrip();
    }, [tripId]),
  );

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const refresh = async () => {
        if (isActive) setMapKey(prev => prev + 1);
      };
      refresh();
      return () => {
        isActive = false;
      };
    }, []),
  );

  // ✅ Listen to FCM for driver arrived notifications
  useEffect(() => {
    console.log('🔔 Searching: Setting up FCM listener...');
    
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log('📱 Searching: FCM Message received:', remoteMessage);
      
      const data = remoteMessage?.data || {};
      const title = remoteMessage?.notification?.title || '';
      const body = remoteMessage?.notification?.body || '';

      console.log('📱 Searching: FCM Data:', {data, title, body});

      const isDriverArrived =
        data?.type === 'driver_arrived' ||
        data?.type === 'trip_message' ||
        title.includes('driver arrived') ||
        body.includes('السائق وصل') ||
        body.includes('السائق سينتظرك');

      console.log('🔍 Searching: Checking driver arrived conditions:', {
        'data.type': data?.type,
        'data.type === driver_arrived': data?.type === 'driver_arrived',
        'data.type === trip_message': data?.type === 'trip_message',
        'title.includes(السائق وصل)': title.includes('السائق وصل'),
        'body.includes(السائق سينتظرك)': body.includes('السائق سينتظرك'),
        'isDriverArrived': isDriverArrived
      });

      if (isDriverArrived) {
        console.log('🚗 Searching: Driver arrived via FCM - driver arrival detected');
      } else {
        console.log('❌ Searching: Driver NOT arrived - conditions not met');
      }
    });

    return unsubscribe;
  }, []);

   const handleCancelRide = () => {
    if (__DEV__) {
      console.log('Cancelling ride...');
    }
    navigation.navigate('CancelRide', {tripId});
  };

  function getBearing(startLat, startLng, destLat, destLng) {
    const toRad = deg => (deg * Math.PI) / 180;
    const toDeg = rad => (rad * 180) / Math.PI;
    const dLon = toRad(destLng - startLng);
    const lat1 = toRad(startLat);
    const lat2 = toRad(destLat);
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    const brng = Math.atan2(y, x);
    return (toDeg(brng) + 360) % 360;
  };

  return (
    <View style={styles.container}>
      {mapRegion?.latitude && mapRegion?.longitude && (
        <MapView
        ref={mapRef}
        key={`map_${mapKey}`}
        provider={MapView.PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={mapRegion}
        region={mapRegion}
        showsUserLocation={true}
        showsMyLocationButton={true}
        followsUserLocation={false}
        >
          {nearbyDrivers.map((driver, index) => (
            <Marker
              key={`driver-${driver.driver_id}-${index}`}
              coordinate={{
                latitude: driver.lat,
                longitude: driver.long,
              }}
              rotation={getBearing(
                driver.lat,
                driver.long,
                location.lat,
                location.lng,
              )}
            >
              {/* <CustomText size={32}>🚗</CustomText> */}
              <Image
                source={require('../../../assets/images/car.png')}
                style={{ width: 45, height: 25 }}
              />
            </Marker>
          ))}

          {location?.lat && location?.lng && (
            <Marker
              coordinate={{
                latitude: location.lat,
                longitude: location.lng,
              }}
              title={t('trip.searching.yourLocation')}
              pinColor={colors.primary}
            />
          )}
        </MapView>
      )}

      <View style={styles.bottomCard}>
        <CustomText variant="h3" style={styles.title} align="center">
          {t('trip.searching.title')}
        </CustomText>

        <View style={{ width: 430, height: 5, alignSelf: 'center', marginBottom: 5 }}>
          <LottieView
            source={require('../../../assets/Lottie/Progress_Bar.json')}
            autoPlay
            loop
            resizeMode="cover"
            style={{
              width: '100%',
              height: '100%',
            }}
          />
        </View>

        <View style={styles.tripDetailsContainer}>
          <View style={styles.locationRow}>
            <View style={[styles.locationIcon, { backgroundColor: '#e3f2fd' }]}>
              <Icon name="location-outline" size={20} color="#1976d2" />
            </View>
            <View style={styles.locationTextContainer}>
              <CustomText variant="caption" style={styles.locationText} numberOfLines={1}>
                {tripdata?.pickup?.address || ''}
              </CustomText>
            </View>
          </View>

          <View style={styles.locationRow}>
            <View style={[styles.locationIcon, { backgroundColor: '#f5f5f5' }]}>
              <Icon name="location-outline" size={20} color="#666" />
            </View>
            <View style={styles.locationTextContainer}>
              <CustomText variant="caption" style={styles.locationText} numberOfLines={1}>
                {tripdata?.dropoff?.address || ''}
              </CustomText>
            </View>
          </View>
        </View>

        <View style={styles.paymentSection}>
          <View style={styles.paymentHeader}>
            <CustomText variant="caption" style={styles.paymentLabel}>{t('trip.searching.paymentMethod')}</CustomText>
            <CustomText variant="h3" style={styles.paymentAmount}>
              {tripdata?.estimated_fare || '0'} {t('app.currency')}
            </CustomText>
          </View>

          <View style={styles.paymentCard}>
            {paymentMethod === 'cash' ? (
              <View style={styles.paymentIconContainer}>
                <Icon name="cash" size={24} color="#4CAF50" />
              </View>
            ) : paymentMethod === 'wallet' ? (
              <View style={styles.paymentIconContainer}>
                <Icon name="wallet" size={24} color="#FF9800" />
              </View>
            ) : (
              <View style={styles.paymentIconContainer}>
                <Icon name="card" size={24} color="#2196F3" />
              </View>
            )}
            <CustomText variant="caption" style={styles.paymentMethod}>
              {paymentMethod === 'cash'
                ? t('trip.searching.cash')
                : paymentMethod === 'wallet'
                ? t('trip.searching.wallet')
                : t('trip.searching.card')}
            </CustomText>
          </View>

          <CustomButton
            title={t('trip.searching.cancelRide')}
            onPress={handleCancelRide}
            style={styles.cancelButton}
            textStyle={styles.cancelButtonText}
          />
        </View>
      </View>
    </View>
  );
};

export default Searching;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  bottomCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  tripDetailsContainer: {
    gap: 15,
    paddingTop: 15,
    marginBottom: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
    minHeight: 45,
  },
  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationText: {
    color: '#333',
  },
  paymentSection: {
    marginTop: 10,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentLabel: {
    color: '#666',
  },
  paymentAmount: {
    color: '#000',
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  paymentIconContainer: {
    marginRight: 12,
  },
  paymentMethod: {
    color: '#333',
  },
  cancelButton: {
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingVertical: 16,
  },
  cancelButtonText: {
    color: '#FFFFFF',
  },
  ProgressBar: {
    width: '100%',
    height: 15,
    backgroundColor: 'red',
  },
});
