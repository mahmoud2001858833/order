import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  Linking,
  Modal,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MapViewDirections from 'react-native-maps-directions';
import { google_key } from '../../../hook/host';
import { CustomText, TripSuccessModal } from '../../../components';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { colors } from '../../../assets/style/colors';
import { useAppTranslation } from '../../../context/useTranslation';
import { getDistanceMatrixETA, getTripData } from '../../../hook/api';
import useTripStatus from '../../../assets/constants/Firebase/TripListener';
import messaging from '@react-native-firebase/messaging';

const normalizeCoordinate = value => {
  const numeric = parseFloat(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const extractFromSource = (source, keys) => {
  if (source == null) {
    return null;
  }

  if (typeof source === 'number' || typeof source === 'string') {
    return normalizeCoordinate(source);
  }

  if (typeof source === 'object') {
    for (const key of keys) {
      if (source[key] != null) {
        const result = normalizeCoordinate(source[key]);
        if (result !== null) {
          return result;
        }
      }
    }
  }

  return null;
};

const extractLatitude = (...sources) => {
  for (const source of sources) {
    const result = extractFromSource(source, ['latitude', 'lat']);
    if (result !== null) {
      return result;
    }
  }
  return null;
};

const extractLongitude = (...sources) => {
  for (const source of sources) {
    const result = extractFromSource(source, ['longitude', 'lng', 'lon']);
    if (result !== null) {
      return result;
    }
  }
  return null;
};

const hasValidCoordinates = coords =>
  coords &&
  Number.isFinite(coords.latitude) &&
  Number.isFinite(coords.longitude);

const sanitizeTextValue = value => {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === 'object') {
    if (typeof value.address === 'string') {
      return value.address;
    }
    if (typeof value.description === 'string') {
      return value.description;
    }
    if (typeof value.label === 'string') {
      return value.label;
    }
    if (typeof value.name === 'string') {
      return value.name;
    }
  }
  return '';
};

const sanitizeNumericValue = value => {
  if (Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d.-]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  if (typeof value === 'object' && value !== null) {
    if (Number.isFinite(value.amount)) {
      return value.amount;
    }
    if (typeof value.value === 'string' || Number.isFinite(value.value)) {
      return sanitizeNumericValue(value.value);
    }
  }
  return null;
};

const extractLocationLabel = value => {
  if (!value) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'object') {
    if (typeof value.address === 'string') {
      return value.address;
    }
    if (typeof value.description === 'string') {
      return value.description;
    }
    if (typeof value.name === 'string') {
      return value.name;
    }
    if (typeof value.label === 'string') {
      return value.label;
    }
    if (Number.isFinite(value.latitude) && Number.isFinite(value.longitude)) {
      return `${value.latitude}, ${value.longitude}`;
    }
  }
  return '';
};

const formatCurrencyValue = value => {
  const numeric = sanitizeNumericValue(value);
  if (numeric === null) {
    return '';
  }
  return numeric.toFixed(2);
};

const TrackingTrip = ({ route }) => {
  const { t } = useAppTranslation();

  const navigation = useNavigation();
  const { tripId } = route.params || {};
  const status = useTripStatus(tripId);

  const mapRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const [userLocation, setUserLocation] = useState(null);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [dropoffLocation, setDropoffLocation] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [driverData, setDriverData] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(180);
  const [driverArrived, setDriverArrived] = useState(false);
  const [tripStarted, setTripStarted] = useState(false);
  const [, setLoading] = useState(false);
  const [, setRefreshing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [tripData, setTripData] = useState(null);
  const [showSOSModal, setShowSOSModal] = useState(false);
  const hasShownSuccessModalRef = useRef(false);

  const SUPPORT_NUMBER = '+962775116201';

  const parseTimeToSeconds = useCallback(text => {
    if (typeof text !== 'string') {
      return 0;
    }

    const lower = text.toLowerCase();
    let total = 0;

    const hourMatch = lower.match(/(\d+)\s*(hour|hours|hr|hrs)/);
    if (hourMatch) {
      total += parseInt(hourMatch[1], 10) * 3600;
    }

    const minuteMatch = lower.match(/(\d+)\s*(minute|minutes|min|mins)/);
    if (minuteMatch) {
      total += parseInt(minuteMatch[1], 10) * 60;
    }

    const secondMatch = lower.match(/(\d+)\s*(second|seconds|sec|secs)/);
    if (secondMatch) {
      total += parseInt(secondMatch[1], 10);
    }

    if (total === 0) {
      const numericValue = parseInt(lower, 10);
      if (!Number.isNaN(numericValue)) {
        total = numericValue;
      }
    }

    return total;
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

        setTripData(mapTripDataForModals(response));

        const driverLat = extractLatitude(
          response?.driver_location,
          response?.driver_current,
          response?.driver?.current_location,
          response?.driver_current_lat,
          response?.driver_accept_lat,
          response?.driver_accept?.latitude,
          response?.driver?.accept_location,
        );
        const driverLng = extractLongitude(
          response?.driver_location,
          response?.driver_current,
          response?.driver?.current_location,
          response?.driver_current_lng,
          response?.driver_accept_lng,
          response?.driver_accept?.longitude,
          response?.driver?.accept_location,
        );

        const pickupLat = extractLatitude(
          response?.pickup,
          response?.pickup_location,
          response?.pickup_lat,
          response?.passenger_pickup_location,
        );
        const pickupLng = extractLongitude(
          response?.pickup,
          response?.pickup_location,
          response?.pickup_lng,
          response?.passenger_pickup_location,
        );

        const dropoffLat = extractLatitude(
          response?.dropoff,
          response?.dropoff_location,
          response?.dropoff_lat,
          response?.destination,
        );
        const dropoffLng = extractLongitude(
          response?.dropoff,
          response?.dropoff_location,
          response?.dropoff_lng,
          response?.destination,
        );

        const driverLocationData =
          Number.isFinite(driverLat) && Number.isFinite(driverLng)
            ? { latitude: driverLat, longitude: driverLng }
            : null;
        const pickupLocationData =
          Number.isFinite(pickupLat) && Number.isFinite(pickupLng)
            ? { latitude: pickupLat, longitude: pickupLng }
            : null;
        const dropoffLocationData =
          Number.isFinite(dropoffLat) && Number.isFinite(dropoffLng)
            ? { latitude: dropoffLat, longitude: dropoffLng }
            : null;

        if (driverLocationData) {
          setDriverLocation(driverLocationData);
        }
        if (pickupLocationData) {
          setPickupLocation(pickupLocationData);
        }
        if (dropoffLocationData) {
          setDropoffLocation(dropoffLocationData);
        }

        const responseStatus = response?.status;
        if (
          response?.driver_arrived ||
          responseStatus === 'arrived_to_pickup'
        ) {
          setDriverArrived(true);
        }

        const responseTripStarted =
          response?.started ||
          responseStatus === 'in_progress' ||
          responseStatus === 'started' ||
          responseStatus === 'trip_started';
        if (responseTripStarted) {
          setTripStarted(true);
        }

        const shouldUseDropoff =
          (tripStarted ||
            responseTripStarted ||
            responseStatus === 'completed' ||
            responseStatus === 'ended' ||
            responseStatus === 'finished') &&
          dropoffLocationData;

        const targetLocation = shouldUseDropoff
          ? dropoffLocationData || pickupLocationData
          : pickupLocationData || dropoffLocationData;

        if (targetLocation) {
          setUserLocation(targetLocation);
        }

        let updatedDistanceText = null;
        let updatedDurationText = null;

        try {
          if (driverLocationData && targetLocation) {
            const response2 = await getDistanceMatrixETA(
              driverLocationData,
              targetLocation,
            );
            if (response2) {
              updatedDistanceText = response2?.distance_text || null;
              updatedDurationText = response2?.duration_text || null;

              const timeInSeconds = parseTimeToSeconds(
                response2?.duration_text,
              );
              if (Number.isFinite(timeInSeconds) && timeInSeconds >= 0) {
                setTimeRemaining(timeInSeconds);
              }
            }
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
      } catch (error) {
        if (__DEV__) {
          console.log('error fetching trip data', error);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tripId, parseTimeToSeconds, tripStarted, mapTripDataForModals],
  );

  useEffect(() => {
    fetchTripData();
  }, [fetchTripData]);

  useEffect(() => {
    let unsubscribeMessaging;
    try {
      unsubscribeMessaging = messaging().onMessage(async remoteMessage => {
        const data = remoteMessage?.data || {};
        const title = remoteMessage?.notification?.title || '';
        const body = remoteMessage?.notification?.body || '';
        const normalizedTitle = title.toLowerCase();
        const normalizedBody = body.toLowerCase();

        const isDriverArrived =
          data?.type === 'driver_arrived' ||
          data?.type === 'trip_message' ||
          normalizedTitle.includes('driver arrived') ||
          normalizedBody.includes('driver arrived') ||
          normalizedBody.includes('السائق وصل') ||
          normalizedBody.includes('السائق سينتظرك');

        const isTripStarted =
          data?.type === 'trip_started_passenger' ||
          normalizedTitle.includes('بدأت الرحلة') ||
          normalizedBody.includes('بدأ السائق') ||
          normalizedBody.includes('رحلة رقم');

        if (isDriverArrived) {
          setDriverArrived(true);
        } else if (isTripStarted) {
          setTripStarted(true);
        }
      });
    } catch (error) {
      if (__DEV__) {
        console.log('Error setting up messaging listener', error);
      }
    }

    return () => {
      if (unsubscribeMessaging) {
        unsubscribeMessaging();
      }
    };
  }, []);

  useEffect(() => {
    if (!tripId) {
      return;
    }

    const normalizedStatus =
      typeof status === 'string' ? status.toLowerCase().trim() : '';

    if (__DEV__) {
      console.log('📡 TrackingTrip status update:', {
        raw: status,
        normalizedStatus,
        hasShownSuccess: hasShownSuccessModalRef.current,
        showSuccessModal,
      });
    }

    if (normalizedStatus.includes('cancel')) {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'MainDrawer' }],
        }),
      );
      return;
    }

    if (
      normalizedStatus === 'in_progress' ||
      normalizedStatus.includes('in_progress') ||
      normalizedStatus.includes('started')
    ) {
      setTripStarted(true);
      return;
    }

    if (normalizedStatus.includes('completed')) {
      hasShownSuccessModalRef.current = true;
      setShowSuccessModal(true);
    }
  }, [navigation, status, tripId, showSuccessModal]);

  useEffect(() => {
    if (!showSuccessModal && !showRatingModal) {
      hasShownSuccessModalRef.current = false;
    }
  }, [showSuccessModal, showRatingModal, tripId]);

  useEffect(() => {
    if (tripStarted && dropoffLocation) {
      setUserLocation(dropoffLocation);
    } else if (!tripStarted && pickupLocation) {
      setUserLocation(pickupLocation);
    }
  }, [tripStarted, dropoffLocation, pickupLocation]);

  useEffect(() => {
    // if (!tripId || status === 'cancelled') {
    //   return undefined;
    // }

    let isSubscribed = true;
    let isFetching = false;

    const intervalId = setInterval(async () => {
      if (!isSubscribed || isFetching) {
        return;
      }

      isFetching = true;

      try {
        const response = await getTripData(tripId);
        if (!isSubscribed || !response) {
          return;
        }

        const newDriverLat = extractLatitude(
          response?.driver_location,
          response?.driver_current,
          response?.driver?.current_location,
          response?.driver_current_lat,
          response?.driver_accept_lat,
          response?.driver_accept?.latitude,
          response?.driver?.accept_location,
        );
        const newDriverLng = extractLongitude(
          response?.driver_location,
          response?.driver_current,
          response?.driver?.current_location,
          response?.driver_current_lng,
          response?.driver_accept_lng,
          response?.driver_accept?.longitude,
          response?.driver?.accept_location,
        );

        const intervalDriverLocation =
          Number.isFinite(newDriverLat) && Number.isFinite(newDriverLng)
            ? { latitude: newDriverLat, longitude: newDriverLng }
            : null;

        const intervalPickupLat = extractLatitude(
          response?.pickup,
          response?.pickup_location,
          response?.pickup_lat,
          response?.passenger_pickup_location,
        );
        const intervalPickupLng = extractLongitude(
          response?.pickup,
          response?.pickup_location,
          response?.pickup_lng,
          response?.passenger_pickup_location,
        );

        const intervalDropoffLat = extractLatitude(
          response?.dropoff,
          response?.dropoff_location,
          response?.dropoff_lat,
          response?.destination,
        );
        const intervalDropoffLng = extractLongitude(
          response?.dropoff,
          response?.dropoff_location,
          response?.dropoff_lng,
          response?.destination,
        );

        const intervalPickupLocation =
          Number.isFinite(intervalPickupLat) &&
          Number.isFinite(intervalPickupLng)
            ? { latitude: intervalPickupLat, longitude: intervalPickupLng }
            : null;

        const intervalDropoffLocation =
          Number.isFinite(intervalDropoffLat) &&
          Number.isFinite(intervalDropoffLng)
            ? { latitude: intervalDropoffLat, longitude: intervalDropoffLng }
            : null;

        const intervalStatus = response?.status;

        if (intervalDriverLocation) {
          setDriverLocation(prev => {
            if (
              prev &&
              Math.abs(prev.latitude - intervalDriverLocation.latitude) <
                0.00001 &&
              Math.abs(prev.longitude - intervalDriverLocation.longitude) <
                0.00001
            ) {
              return prev;
            }
            return intervalDriverLocation;
          });
        }

        if (intervalPickupLocation) {
          setPickupLocation(intervalPickupLocation);
        }

        if (intervalDropoffLocation) {
          setDropoffLocation(intervalDropoffLocation);
        }

        if (
          response?.driver_arrived ||
          intervalStatus === 'arrived_to_pickup'
        ) {
          setDriverArrived(true);
        }

        if (
          response?.started ||
          intervalStatus === 'in_progress' ||
          intervalStatus === 'started' ||
          intervalStatus === 'trip_started'
        ) {
          setTripStarted(true);
        }

        const shouldUseDropoffInterval =
          (tripStarted ||
            response?.started ||
            intervalStatus === 'in_progress' ||
            intervalStatus === 'completed' ||
            intervalStatus === 'ended' ||
            intervalStatus === 'finished') &&
          (intervalDropoffLocation || dropoffLocation);

        const intervalTargetLocation = shouldUseDropoffInterval
          ? intervalDropoffLocation ||
            dropoffLocation ||
            intervalPickupLocation ||
            pickupLocation
          : intervalPickupLocation ||
            pickupLocation ||
            intervalDropoffLocation ||
            dropoffLocation;

        if (intervalTargetLocation) {
          setUserLocation(intervalTargetLocation);
        }

        if (intervalDriverLocation && intervalTargetLocation) {
          try {
            const distanceResponse = await getDistanceMatrixETA(
              intervalDriverLocation,
              intervalTargetLocation,
            );
            if (!isSubscribed) {
              return;
            }
            if (distanceResponse) {
              const timeInSeconds = parseTimeToSeconds(
                distanceResponse?.duration_text,
              );
              if (Number.isFinite(timeInSeconds) && timeInSeconds >= 0) {
                setTimeRemaining(timeInSeconds);
              }

              setDriverData(prev => ({
                ...prev,
                distance: distanceResponse?.distance_text ?? prev.distance,
                timeAway: distanceResponse?.duration_text ?? prev.timeAway,
              }));
            }
          } catch (error) {
            if (__DEV__) {
              console.log('Error updating distance', error);
            }
          }
        }
      } catch (error) {
        if (__DEV__) {
          console.log('Error fetching driver location', error);
        }
      } finally {
        isFetching = false;
      }
    }, 3000);

    return () => {
      isSubscribed = false;
      clearInterval(intervalId);
    };
  }, [
    tripId,
    // status,
    tripStarted,
    dropoffLocation,
    pickupLocation,
    parseTimeToSeconds,
  ]);

  useEffect(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    if (Number.isFinite(timeRemaining) && timeRemaining > 0) {
      countdownTimerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (!Number.isFinite(prev)) {
            return prev;
          }
          if (prev <= 1) {
            if (countdownTimerRef.current) {
              clearInterval(countdownTimerRef.current);
              countdownTimerRef.current = null;
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    };
  }, [timeRemaining]);

  const formatTimeFromSeconds = seconds => {
    if (!Number.isFinite(seconds)) {
      return '0:00';
    }
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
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

    console.log('🗺️ Calculated region:', region);
    return region;
  };

  const handleRefresh = () => {
    fetchTripData(true);
  };

  const handleRateDriver = () => {
    // setShowSuccessModal(false);
    setShowRatingModal(true);
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    // Navigate back to main screen
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'MainDrawer' }],
      }),
    );
  };

  const mapTripDataForModals = useCallback(
    response => {
      if (!response) {
        return null;
      }

      const pickupLabel =
        extractLocationLabel(response?.pickup) ||
        extractLocationLabel(response?.pickup_location) ||
        extractLocationLabel(response?.pickup_address) ||
        extractLocationLabel(response?.passenger_pickup_location);

      const destinationLabel =
        extractLocationLabel(response?.dropoff) ||
        extractLocationLabel(response?.destination) ||
        extractLocationLabel(response?.dropoff_location);

      const durationSeconds =
        sanitizeNumericValue(response?.duration) ??
        parseTimeToSeconds(
          sanitizeTextValue(
            response?.duration_text ||
              response?.estimated_duration ||
              response?.timeAway ||
              response?.trip_duration,
          ),
        );

      const driverRatingValue =
        sanitizeNumericValue(response?.driver?.driver_profile?.rating) ??
        sanitizeNumericValue(response?.driver?.rating) ??
        0;

      const driverReviewsValue =
        sanitizeNumericValue(response?.driver?.driver_profile?.reviews_count) ??
        sanitizeNumericValue(response?.driver?.reviews) ??
        0;

      const estimatedFare =
        sanitizeNumericValue(response?.fare_breakdown?.total) ??
        sanitizeNumericValue(response?.total_fare) ??
        sanitizeNumericValue(response?.estimated_fare);

      return {
        pickup: sanitizeTextValue(pickupLabel),
        destination: sanitizeTextValue(destinationLabel),
        duration: Number.isFinite(durationSeconds) ? durationSeconds : 0,
        paymentMethod: sanitizeTextValue(
          response?.paymentMethod ||
            response?.payment_method ||
            response?.payment_type ||
            response?.payment,
        ),
        driverName: sanitizeTextValue(response?.driver?.name),
        driverImage: sanitizeTextValue(response?.driver?.avatar),
        driverRating: Number.isFinite(driverRatingValue)
          ? driverRatingValue
          : 0,
        driverReviews: Number.isFinite(driverReviewsValue)
          ? driverReviewsValue
          : 0,
        vehicleInfo: sanitizeTextValue(
          response?.driver?.driver_profile?.vehicle?.model,
        ),
        baseFare: formatCurrencyValue(
          response?.fare_breakdown?.base ?? response?.base_fare,
        ),
        distanceFare: formatCurrencyValue(
          response?.fare_breakdown?.distance ?? response?.distance_fare,
        ),
        timeFare: formatCurrencyValue(
          response?.fare_breakdown?.time ?? response?.time_fare,
        ),
        totalFare: formatCurrencyValue(estimatedFare),
        driverId: sanitizeTextValue(
          response?.driver?.id || response?.driver_id || response?.driver?.uuid,
        ),
        tripId: sanitizeTextValue(response?.id || response?._id || tripId),
      };
    },
    [parseTimeToSeconds, tripId],
  );

  const renderStars = ratingValue => {
    const numericRating = Number(ratingValue);
    const rating = Number.isFinite(numericRating)
      ? Math.max(0, Math.min(numericRating, 5))
      : 0;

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

  const getRatingDisplay = ratingValue => {
    const numericRating = Number(ratingValue);
    if (!Number.isFinite(numericRating) || numericRating <= 0) {
      return '--';
    }
    return numericRating.toFixed(1);
  };

  useEffect(() => {
    return () => console.groupEnd();
  }, []);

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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.mapContainer}>
        {hasValidCoordinates(driverLocation) &&
          hasValidCoordinates(userLocation) && (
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
                  <Icon name="car" size={24} color="#FF6B35" />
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
                    try {
                      if (
                        result &&
                        Array.isArray(result.coordinates) &&
                        result.coordinates.length > 0 &&
                        mapRef.current
                      ) {
                        setTimeout(() => {
                          if (mapRef.current && result.coordinates.length > 0) {
                            console.log(
                              '📏 Fitting to coordinates:',
                              result.coordinates.length,
                            );
                            mapRef.current?.fitToCoordinates(
                              result.coordinates,
                              {
                                edgePadding: {
                                  top: 100,
                                  right: 50,
                                  bottom: 300,
                                  left: 50,
                                },
                                animated: true,
                              },
                            );
                          }
                        }, 500);
                      } else {
                        console.warn(
                          '⚠️ No coordinates from MapViewDirections',
                        );
                      }
                    } catch (error) {
                      console.error('❌ Error during fitToCoordinates:', error);
                    }
                    console.groupEnd();
                  }}
                  onError={errorMessage => {
                    console.error('❌ MapViewDirections error:', errorMessage);
                  }}
                />
              )}
            </MapView>
          )}
      </View>

      {/* Bottom Info Card */}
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
            {t('trip.trackingTrip.driverOnWay')}{' '}
            {formatTimeFromSeconds(timeRemaining)} {t('trip.trackingTrip.away')}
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
                {sanitizeTextValue(driverData?.name)}
              </CustomText>
              <View style={styles.ratingContainer}>
                {renderStars(driverData?.rating)}
                <CustomText style={styles.ratingText}>
                  {getRatingDisplay(driverData?.rating)}
                </CustomText>
              </View>
              <View style={styles.driverLocation}>
                <Icon name="location" size={14} color="#666" />
                <CustomText style={styles.locationText}>
                  {sanitizeTextValue(driverData?.distance)}{' '}
                  {t('trip.trackingTrip.away')}
                </CustomText>
              </View>
            </View>
          </View>
        </View>
      </View>

      <TripSuccessModal
        isVisible={showSuccessModal}
        onClose={handleSuccessModalClose}
        tripData={tripData}
        onRateDriver={handleRateDriver}
      />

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

export default TrackingTrip;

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
  shareButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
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
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  ratingText: { fontSize: 13, color: '#666', marginLeft: 4 },
  driverLocation: { flexDirection: 'row', alignItems: 'center' },
  locationText: { fontSize: 13, color: '#666', marginLeft: 4 },
  driverRight: { marginLeft: 12 },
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
