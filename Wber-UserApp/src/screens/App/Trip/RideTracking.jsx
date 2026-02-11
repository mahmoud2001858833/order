/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  Alert,
  Linking,
  Modal,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MapViewDirections from 'react-native-maps-directions';
import { google_key } from '../../../hook/host';
import { CustomButton, CustomText } from '../../../components';
import { colors } from '../../../assets/style/colors';
import { useAppTranslation } from '../../../context/useTranslation';
import { getDistanceMatrixETA, getTripData } from '../../../hook/api';
import useTripStatus from '../../../assets/constants/Firebase/TripListener';
import { CommonActions } from '@react-navigation/native';

const RideTracking = ({ navigation, route }) => {
  const { t } = useAppTranslation();
  const { tripId, paymentMethod } = route.params || {};

  const mapRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const status = useTripStatus(tripId);

  const [userLocation, setUserLocation] = useState();

  const [driverLocation, setDriverLocation] = useState();

  // Driver info
  const [driverData, setDriverData] = useState();

  const [amount, setAmount] = useState('12.50');
  const [timeRemaining, setTimeRemaining] = useState(180);
  const [, setRouteCoordinates] = useState(null);
  const [, setLoading] = useState(false);
  const [, setRefreshing] = useState(false);
  const [showSOSModal, setShowSOSModal] = useState(false);

  const SUPPORT_NUMBER = '+962775116201';

  const parseTimeToSeconds = useCallback(text => {
    if (typeof text !== 'string') {
      return 0;
    }

    const timeStr = text.toLowerCase();
    let totalSeconds = 0;

    // Handle hours
    const hourMatch = timeStr.match(/(\d+)\s*hour/);
    if (hourMatch) {
      totalSeconds += parseInt(hourMatch[1], 10) * 3600;
    }

    // Handle minutes
    const minMatch = timeStr.match(/(\d+)\s*min/);
    if (minMatch) {
      totalSeconds += parseInt(minMatch[1], 10) * 60;
    }

    // Handle seconds
    const secMatch = timeStr.match(/(\d+)\s*sec/);
    if (secMatch) {
      totalSeconds += parseInt(secMatch[1], 10);
    }

    return totalSeconds;
  }, []);

  const fetchTripData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const response = await getTripData(tripId);
        if (__DEV__) {
          console.log('response', response);
        }

        if (!response) {
          return;
        }

        const driverLat = parseFloat(response?.driver_accept_lat);
        const driverLng = parseFloat(response?.driver_accept_lng);
        const driverLocationData = {
          latitude: driverLat,
          longitude: driverLng,
        };

        const pickupLat = parseFloat(response?.pickup?.latitude);
        const pickupLng = parseFloat(response?.pickup?.longitude);
        const pickupLocation = {
          latitude: pickupLat,
          longitude: pickupLng,
        };

        if (Number.isFinite(pickupLat) && Number.isFinite(pickupLng)) {
          setUserLocation(pickupLocation);
        }

        if (Number.isFinite(driverLat) && Number.isFinite(driverLng)) {
          setDriverLocation(driverLocationData);
        }

        let updatedDistanceText = null;
        let updatedDurationText = null;

        try {
          const response2 = await getDistanceMatrixETA(
            response?.pickup,
            driverLocationData,
          );
          if (response2) {
            updatedDistanceText = response2?.distance_text || null;
            updatedDurationText = response2?.duration_text || null;

            const timeInSeconds = parseTimeToSeconds(response2?.duration_text);
            setTimeRemaining(timeInSeconds);
          }
        } catch (error) {
          if (__DEV__) {
            console.log('error calculating ETA', error);
          }
        }

        setDriverData(prev => ({
          ...prev,
          name: response?.driver?.name ?? prev.name,
          phone: response?.driver?.phone ?? prev.phone,
          rating: response?.driver?.driver_profile?.rating ?? prev.rating,
          distance: updatedDistanceText ?? prev.distance,
          timeAway: updatedDurationText ?? prev.timeAway,
          vehicle: response?.driver?.driver_profile?.vehicle ?? prev.vehicle,
          image: response?.driver?.avatar ?? prev.image,
        }));

        if (
          response?.estimated_fare !== undefined &&
          response?.estimated_fare !== null
        ) {
          setAmount(String(response.estimated_fare));
        }
      } catch (error) {
        if (__DEV__) {
          console.log('error fetching trip data', error);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tripId, parseTimeToSeconds],
  );

  useEffect(() => {
    fetchTripData();
  }, [fetchTripData]);

  useEffect(() => {
    if (!tripId || status === 'cancelled') {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'MainDrawer' }],
        }),
      );
    } else if (status === 'in_progress') {
      navigation.navigate('TrackingTrip', {
        tripId,
        paymentMethod,
      });
    }

    const intervalId = setInterval(async () => {
      try {
        const response = await getTripData(tripId);
        if (
          response &&
          response?.driver_accept_lat &&
          response?.driver_accept_lng
        ) {
          const newDriverLocation = {
            latitude: parseFloat(response.driver_accept_lat),
            longitude: parseFloat(response.driver_accept_lng),
          };

          console.log('📍 Updating driver location:', newDriverLocation);
          if (
            Number.isFinite(newDriverLocation.latitude) &&
            Number.isFinite(newDriverLocation.longitude)
          ) {
            setDriverLocation(newDriverLocation);
          }

          if (userLocation) {
            try {
              const distanceResponse = await getDistanceMatrixETA(
                userLocation,
                newDriverLocation,
              );
              if (distanceResponse) {
                const distanceText = distanceResponse?.distance_text || null;
                const durationText = distanceResponse?.duration_text || null;

                setDriverData(prev => ({
                  ...prev,
                  distance: distanceText ?? prev.distance,
                  timeAway: durationText ?? prev.timeAway,
                }));
              }
            } catch (error) {
              console.log('Error updating distance:', error);
            }
          }
        }
      } catch (error) {
        console.log('Error fetching driver location:', error);
      }
    }, 3000); // Update every 3 seconds

    return () => clearInterval(intervalId);
  }, [tripId, status, userLocation, navigation, paymentMethod]);

  useEffect(() => {
    // console.log('⏱ Countdown timer started (every 1s)');
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    countdownTimerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        const newValue = prev - 1;
        // console.log('⏲️ Countdown tick:', newValue);
        if (newValue <= 0) {
          // console.log('🛑 Countdown reached zero');
          clearInterval(countdownTimerRef.current);
          return 0;
        }
        return newValue;
      });
    }, 1000);

    return () => {
      // console.log('🧹 Clearing countdown timer');
      clearInterval(countdownTimerRef.current);
    };
  }, []);

  const formatTimeFromSeconds = seconds => {
    if (seconds <= 0) {
      return '0:00';
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  };

  const calculateMapRegion = (origin, destination) => {
    if (!origin || !destination) {
      console.warn('⚠️ Missing origin or destination');
      return {
        latitude: 31.9539,
        longitude: 35.9106,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }

    const minLat = Math.min(origin.latitude, destination.latitude);
    const maxLat = Math.max(origin.latitude, destination.latitude);
    const minLng = Math.min(origin.longitude, destination.longitude);
    const maxLng = Math.max(origin.longitude, destination.longitude);

    const latDelta = (maxLat - minLat) * 1.2;
    const lngDelta = (maxLng - minLng) * 1.2;

    const region = {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(latDelta, 0.05),
      longitudeDelta: Math.max(lngDelta, 0.05),
    };

    // console.log('🗺️ Calculated region:', region);
    return region;
  };

  const handleRefresh = () => {
    fetchTripData(true);
  };

  const renderStars = rating => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Icon key={`full-${i}`} name="star" size={14} color="#FFD700" />,
      );
    }

    if (hasHalfStar) {
      stars.push(
        <Icon key="half" name="star-half" size={14} color="#FFD700" />,
      );
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(
        <Icon
          key={`empty-${i}`}
          name="star-outline"
          size={14}
          color="#FFD700"
        />,
      );
    }

    return stars;
  };

  const handleCallDriver = () => {
    const phoneNumber = driverData?.phone;
    const appUrl = `tel:${phoneNumber}`;
    Linking.openURL(appUrl);
  };

  const handleCallSOS = () => {
    setShowSOSModal(true);
  };

  const handleCall911 = () => {
    setShowSOSModal(false);
    Linking.openURL('tel:911');
  };

  const handleCallSupport = () => {
    setShowSOSModal(false);
    Linking.openURL(`tel:${SUPPORT_NUMBER}`);
  };

  const handleMessageDriver = () => {
    const phoneNumber = driverData?.phone;
    const message = t('trip.rideTracking.whatsappGreeting');
    const appUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
      message,
    )}`;
    Linking.openURL(appUrl);
  };

  const handleCancelRide = () => {
    // console.log('Cancelling ride...');
    navigation.navigate('CancelRide', { tripId });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.mapContainer}>
        {driverLocation && userLocation && (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={calculateMapRegion(driverLocation, userLocation)}
            showsUserLocation={false}
            showsMyLocationButton={false}
            showsCompass={true}
          >
            {/* Driver Marker */}
            <Marker coordinate={driverLocation}>
              <View style={styles.driverMarker}>
                <Icon name="car" size={24} color={colors.primary} />
              </View>
            </Marker>

            {/* Destination Marker */}
            <Marker coordinate={userLocation}>
              <View style={styles.userMarker}>
                <Icon name="location" size={20} color="#2C8EB3" />
              </View>
            </Marker>

            {driverLocation && userLocation && (
              <MapViewDirections
                origin={driverLocation}
                destination={userLocation}
                apikey={google_key}
                strokeWidth={5}
                strokeColor={colors.primary}
                optimizeWaypoints={false}
                resetOnChange={false}
                onReady={result => {
                  // console.group('🗺️ MapViewDirections onReady');
                  try {
                    // console.log('Result keys:', Object.keys(result || {}));
                    // console.log(
                    //   'Coordinates count:',
                    //   result?.coordinates?.length || 0,
                    // );
                    if (
                      result &&
                      Array.isArray(result.coordinates) &&
                      result.coordinates.length > 0 &&
                      mapRef.current
                    ) {
                      setRouteCoordinates(result.coordinates);
                      // console.log('✅ Route coordinates set');

                      setTimeout(() => {
                        if (mapRef.current && result.coordinates.length > 0) {
                          // console.log(
                          //   '📏 Fitting to coordinates:',
                          //   result.coordinates.length,
                          // );
                          mapRef.current?.fitToCoordinates(result.coordinates, {
                            edgePadding: {
                              top: 100,
                              right: 50,
                              bottom: 300,
                              left: 50,
                            },
                            animated: true,
                          });
                        }
                      }, 500);
                    } else {
                      console.warn('⚠️ No coordinates from MapViewDirections');
                    }
                  } catch (error) {
                    console.error('❌ Error during fitToCoordinates:', error);
                  }
                  // console.groupEnd();
                }}
                onError={errorMessage => {
                  console.error('❌ MapViewDirections error:', errorMessage);
                }}
              />
            )}
          </MapView>
        )}
      </View>

      <View style={styles.bottomCard}>
        <View style={styles.cardHeader}>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={handleRefresh}
          >
            <Icon name="refresh" size={20} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.sosButton} onPress={handleCallSOS}>
            <Feather name="alert-triangle" size={20} color="#fff" />
            <CustomText variant="caption" color={'#fff'}>
              {' '}
              {t('trip.sos')}
            </CustomText>
          </TouchableOpacity>
        </View>

        <View style={styles.arrivalStatus}>
          <CustomText style={styles.arrivalText}>
            {t('trip.rideTracking.driverArriving')}{' '}
            {formatTimeFromSeconds(timeRemaining)}
          </CustomText>
        </View>

        <View style={styles.driverSection}>
          <View style={styles.driverLeft}>
            <Image
              source={{ uri: driverData?.image }}
              style={styles.driverImage}
            />
            <View style={styles.driverDetails}>
              <CustomText style={styles.driverName}>
                {driverData?.name}
              </CustomText>

              <View style={styles.driverLocation}>
                <Icon name="location" size={14} color="#666" />
                <CustomText style={styles.locationText}>
                  {driverData?.distance} {t('trip.rideTracking.away')}
                </CustomText>
              </View>

              <View style={styles.ratingContainer}>
                {renderStars(driverData?.rating)}
                <CustomText style={styles.ratingText}>
                  ({driverData?.rating})
                </CustomText>
              </View>
            </View>
          </View>
        </View>

        {/* Payment Section */}
        <View style={styles.paymentSection}>
          <View style={styles.paymentHeader}>
            <CustomText style={styles.paymentLabel}>
              {t('trip.rideTracking.paymentMethod')}
            </CustomText>
            <CustomText style={styles.paymentAmount}>
              {amount} {t('app.currency')}
            </CustomText>
          </View>

          <View style={styles.paymentCard}>
            {paymentMethod === 'cash' ? (
              <Icon name="cash" size={24} color="#4CAF50" />
            ) : paymentMethod === 'wallet' ? (
              <Icon name="wallet" size={24} color="#FF9800" />
            ) : (
              <Icon name="card" size={24} color="#2196F3" />
            )}
            <CustomText style={styles.paymentMethod}>
              {paymentMethod === 'cash'
                ? t('trip.rideTracking.cash')
                : paymentMethod === 'wallet'
                ? t('trip.rideTracking.wallet')
                : t('trip.rideTracking.card')}
            </CustomText>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleCallDriver}
          >
            <Icon name="call" size={24} color="#000" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleMessageDriver}
          >
            <Icon name="chatbubble" size={24} color="#000" />
          </TouchableOpacity>

          <CustomButton
            title={t('trip.rideTracking.cancelRide')}
            style={styles.cancelButton}
            textStyle={styles.cancelButtonText}
            onPress={handleCancelRide}
          />
        </View>
      </View>

      {/* SOS Modal */}
      <Modal
        visible={showSOSModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSOSModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSOSModal(false)}
        >
          <View style={styles.sosModalContainer}>
            <View style={styles.sosModalHeader}>
              <View style={styles.sosIconContainer}>
                <Feather name="alert-triangle" size={28} color="#fff" />
              </View>
              <CustomText style={styles.sosModalTitle}>
                {t('trip.sosModal.title')}
              </CustomText>
              <CustomText style={styles.sosModalSubtitle}>
                {t('trip.sosModal.subtitle')}
              </CustomText>
            </View>

            <View style={styles.sosOptionsContainer}>
              <TouchableOpacity
                style={styles.sosOption}
                onPress={handleCall911}
              >
                <View style={styles.sosOptionIconEmergency}>
                  <Icon name="call" size={24} color="#fff" />
                </View>
                <View style={styles.sosOptionText}>
                  <CustomText style={styles.sosOptionTitle}>
                    {t('trip.sosModal.emergency')}
                  </CustomText>
                  <CustomText style={styles.sosOptionDesc}>
                    {t('trip.sosModal.emergencyDesc')}
                  </CustomText>
                </View>
                <Icon name="chevron-forward" size={20} color="#999" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sosOption}
                onPress={handleCallSupport}
              >
                <View style={styles.sosOptionIconSupport}>
                  <Icon name="headset" size={24} color="#fff" />
                </View>
                <View style={styles.sosOptionText}>
                  <CustomText style={styles.sosOptionTitle}>
                    {t('trip.sosModal.support')}
                  </CustomText>
                  <CustomText style={styles.sosOptionDesc}>
                    {t('trip.sosModal.supportDesc')}
                  </CustomText>
                </View>
                <Icon name="chevron-forward" size={20} color="#999" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.sosCancelButton}
              onPress={() => setShowSOSModal(false)}
            >
              <CustomText style={styles.sosCancelText}>
                {t('trip.sosModal.cancel')}
              </CustomText>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

export default RideTracking;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  driverMarker: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  userMarker: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
    maxHeight: '55%',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    width: '100%',
  },
  refreshButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sosButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'red',
    padding: 5,
    borderRadius: 10,
  },
  arrivalStatus: { marginBottom: 20 },
  arrivalText: { fontSize: 18, fontWeight: '600', color: '#000' },
  driverSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  driverLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  driverImage: { width: 50, height: 50, borderRadius: 25, marginRight: 12 },
  driverDetails: { flex: 1 },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  driverLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  locationText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  vehicleText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
  },
  driverRight: {
    marginLeft: 12,
  },
  paymentSection: {
    marginBottom: 15,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  paymentLabel: {
    fontSize: 13,
    color: '#666',
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: '700',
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
    gap: 12,
  },
  paymentMethod: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 14,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  // SOS Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sosModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 340,
    overflow: 'hidden',
  },
  sosModalHeader: {
    backgroundColor: '#DC3545',
    padding: 24,
    alignItems: 'center',
  },
  sosIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  sosModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sosModalSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  sosOptionsContainer: {
    padding: 16,
  },
  sosOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 12,
  },
  sosOptionIconEmergency: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DC3545',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sosOptionIconSupport: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sosOptionText: {
    flex: 1,
  },
  sosOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  sosOptionDesc: {
    fontSize: 13,
    color: '#666',
  },
  sosCancelButton: {
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  sosCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});
