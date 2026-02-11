import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
  PermissionsAndroid,
  Modal,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import {
  MainContainer,
  CustomText,
  CustomButton,
  CustomLoading,
  TripSummaryModal,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import Icon from 'react-native-vector-icons/Ionicons';
import { CommonActions } from '@react-navigation/native';
import { useAppTranslation } from '../../../context/useTranslation';
import Geolocation from 'react-native-geolocation-service';
import { EndTrip, GetTrip } from '../../../hook/api';
import MapViewDirections from 'react-native-maps-directions';
import { google_key } from '../../../hook/host';
import useDriverStatus from '../../../assets/Firebase/DriverLestener';

const DEFAULT_REGION_DELTA = 0.01;

const ActiveTrip = ({ navigation, route }) => {
  const { tripId, TripData } = route.params || {};
  const { t } = useAppTranslation();


  // Initialize tripData with TripData from params if available, otherwise null
  const [tripData, setTripData] = useState(TripData || null);

  const driverLocation = useDriverStatus(tripData?.trip?.driver_id);
  const [location, setLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoading2, setIsLoading2] = useState(false);
  const [region, setRegion] = useState(null);
  const [isRegionChanging, setIsRegionChanging] = useState(false);
  const [showTripSummaryModal, setShowTripSummaryModal] = useState(false);
  const [showSOSModal, setShowSOSModal] = useState(false);
  const mapRef = useRef(null);

  const isValidCoordinate = useCallback(
    coord =>
      Boolean(
        coord &&
          Number.isFinite(coord.latitude) &&
          Number.isFinite(coord.longitude),
      ),
    [],
  );

  const isValidRegion = useCallback(
    regionValue =>
      Boolean(
        regionValue &&
          Number.isFinite(regionValue.latitude) &&
          Number.isFinite(regionValue.longitude) &&
          Number.isFinite(regionValue.latitudeDelta) &&
          Number.isFinite(regionValue.longitudeDelta),
      ),
    [],
  );

  const createRegionFromCoordinate = useCallback(
    coord => {
      if (!isValidCoordinate(coord)) {
        return null;
      }

      return {
        latitude: coord.latitude,
        longitude: coord.longitude,
        latitudeDelta: DEFAULT_REGION_DELTA,
        longitudeDelta: DEFAULT_REGION_DELTA,
      };
    },
    [isValidCoordinate],
  );

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'This app needs access to your location to show your position on the map.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const getCurrentLocation = useCallback(() => {
    setIsRegionChanging(true);
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        const currentLocation = { latitude, longitude };
        setLocation(currentLocation);

        // Only update region if map is ready to prevent conflicts
        const nextRegion = createRegionFromCoordinate(currentLocation);
        if (nextRegion) {
          setRegion(nextRegion);
        }
        setIsRegionChanging(false);
      },
      error => {
        console.log(error.code, error.message);
        Alert.alert('Location Error', 'Unable to get your current location');
        setIsRegionChanging(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  }, [createRegionFromCoordinate]);

  useEffect(() => {
    const initializeLocation = async () => {
      const hasPermission = await requestLocationPermission();
      if (hasPermission) {
        getCurrentLocation();
      }
    };
    initializeLocation();
  }, [getCurrentLocation]);

  // Trip data

  useEffect(() => {
    // If tripId is missing, don't fetch
    if (!tripId) {
      console.error('Trip ID is missing in ActiveTrip');
      setIsLoading(false);
      return;
    }

    // If we already have valid tripData from params, skip fetching
    if (TripData && TripData.trip) {
      console.log('Using TripData from params, skipping fetch');
      setIsLoading(false);
      return;
    }

    const fetchTripData = async () => {
      setIsLoading(true);
      try {
        const response = await GetTrip(tripId);
        if (response) {
          setTripData(response);
        } else {
          console.error('GetTrip returned null or undefined');
          // If we have TripData from params, keep using it
          if (!TripData) {
            Alert.alert(t('common.error'), t('trip.tripDetails.error'));
          }
        }
      } catch (error) {
        console.error('Error fetching trip data:', error);
        // If we have TripData from params, keep using it
        if (!TripData) {
          Alert.alert(t('common.error'), t('trip.tripDetails.error'));
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchTripData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId]);

  const normalizedTrip = useMemo(() => {
    if (!tripData) {
      return null;
    }
    const rawTrip = tripData?.trip ?? tripData;
    if (!rawTrip) {
      return null;
    }

    const parseCoordinate = value => {
      const floatValue = parseFloat(value);
      return Number.isFinite(floatValue) ? floatValue : null;
    };

    const pickupLatitude =
      parseCoordinate(rawTrip?.pickup?.latitude) ??
      parseCoordinate(rawTrip?.pickup_lat);
    const pickupLongitude =
      parseCoordinate(rawTrip?.pickup?.longitude) ??
      parseCoordinate(rawTrip?.pickup_lng);

    const deliveryLatitude =
      parseCoordinate(rawTrip?.delivery?.latitude) ??
      parseCoordinate(rawTrip?.dropoff_lat);
    const deliveryLongitude =
      parseCoordinate(rawTrip?.delivery?.longitude) ??
      parseCoordinate(rawTrip?.dropoff_lng);

    const senderData = tripData?.user ?? rawTrip?.sender;

    return {
      ...rawTrip,
      pickup: {
        latitude: pickupLatitude,
        longitude: pickupLongitude,
        address:
          rawTrip?.pickup?.address ??
          rawTrip?.pickup_name ??
          rawTrip?.pickup?.name ??
          '',
        details:
          rawTrip?.pickup?.details ?? rawTrip?.pickup_details ?? undefined,
      },
      delivery: {
        latitude: deliveryLatitude,
        longitude: deliveryLongitude,
        address:
          rawTrip?.delivery?.address ??
          rawTrip?.dropoff_name ??
          rawTrip?.delivery?.name ??
          '',
        details:
          rawTrip?.delivery?.details ?? rawTrip?.dropoff_details ?? undefined,
      },
      sender: senderData
        ? {
            name: senderData?.name ?? '',
            phone: senderData?.phone ?? '',
            avatar:
              senderData?.avatar ??
              (typeof senderData?.name === 'string' &&
              senderData?.name?.length > 0
                ? senderData?.name?.[0]?.toUpperCase()
                : 'U'),
          }
        : undefined,
    };
  }, [tripData]);

  const driverCoordinate = useMemo(() => {
    if (isValidCoordinate(location)) {
      return {
        latitude: location.latitude,
        longitude: location.longitude,
      };
    }

    const latitude = parseFloat(
      normalizedTrip?.driver_accept_lat ?? normalizedTrip?.driver_lat,
    );
    const longitude = parseFloat(
      normalizedTrip?.driver_accept_lng ?? normalizedTrip?.driver_lng,
    );

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return { latitude, longitude };
    }

    return null;
  }, [isValidCoordinate, location, normalizedTrip]);

  const dropoffCoordinate = useMemo(() => {
    const latitude = normalizedTrip?.delivery?.latitude;
    const longitude = normalizedTrip?.delivery?.longitude;

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return { latitude, longitude };
    }
    return null;
  }, [normalizedTrip]);

  useEffect(() => {
    if (isValidRegion(region)) {
      return;
    }

    if (isValidCoordinate(location)) {
      const nextRegion = createRegionFromCoordinate(location);
      if (nextRegion) {
        setRegion(nextRegion);
      }
      return;
    }

    if (isValidCoordinate(dropoffCoordinate)) {
      const nextRegion = createRegionFromCoordinate(dropoffCoordinate);
      if (nextRegion) {
        setRegion(nextRegion);
      }
    }
  }, [
    createRegionFromCoordinate,
    dropoffCoordinate,
    isValidCoordinate,
    isValidRegion,
    location,
    region,
  ]);

  const routeCoordinates = useMemo(() => {
    const coords = [];

    if (isValidCoordinate(driverCoordinate)) {
      coords.push(driverCoordinate);
    }

    if (isValidCoordinate(dropoffCoordinate)) {
      coords.push(dropoffCoordinate);
    }

    return coords;
  }, [driverCoordinate, dropoffCoordinate, isValidCoordinate]);

  useEffect(() => {
    if (isRegionChanging || routeCoordinates.length === 0 || !mapRef.current) {
      return;
    }

    const safeRouteCoordinates = routeCoordinates.filter(isValidCoordinate);

    if (safeRouteCoordinates.length < 2) {
      return;
    }

    try {
      mapRef.current.fitToCoordinates(safeRouteCoordinates, {
        edgePadding: { top: 80, right: 80, bottom: 80, left: 80 },
        animated: true,
      });
    } catch (error) {
      console.warn('Unable to fit map to coordinates', error);
    }
  }, [isRegionChanging, isValidCoordinate, routeCoordinates]);

  const openGoogleMaps = loc => {
    if (!isValidCoordinate(loc)) {
      Alert.alert(t('common.error'), t('trip.tripDetails.error'));
      return;
    }

    const label = 'Destination';
    let url = '';

    const lat = loc.latitude;
    const lon = loc.longitude;

    if (Platform.OS === 'ios') {
      url = `http://maps.apple.com/?ll=${lat},${lon}&q=${label}`;
    } else {
      url = `geo:${lat},${lon}?q=${lat},${lon}(${label})`;
    }

    Linking.canOpenURL(url)
      .then(supported => {
        if (!supported) {
          url = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
        }
        return Linking.openURL(url);
      })
      .catch(err => console.error('Error opening map', err));
  };

  const handleEndTrip = async () => {
    setIsLoading2(true);
    try {
      await EndTrip(tripId);
      setShowTripSummaryModal(true);
    } catch (error) {
      console.error('Error updating trip status:', error);
    } finally {
      setIsLoading2(false);
    }
  };

  const handleCloseTripSummaryModal = () => {
    setShowTripSummaryModal(false);
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'MainTab' }],
      }),
    );
  };

  const handleSOSPress = () => {
    setShowSOSModal(true);
  };

  const handleEmergencyCall = () => {
    setShowSOSModal(false);
    const emergencyNumber = 'tel:911';
    Linking.openURL(emergencyNumber).catch(() => {
      Alert.alert(t('common.error'), t('trip.tripDetails.unableToCall'));
    });
  };

  const handleSupportCall = () => {
    setShowSOSModal(false);
    const supportNumber = `tel:${t('trip.sos.supportNumber')}`;
    Linking.openURL(supportNumber).catch(() => {
      Alert.alert(t('common.error'), t('trip.tripDetails.unableToCall'));
    });
  };

  return (
    <MainContainer backgroundColor="#FFFFFF">
      {isLoading ? (
        <View style={styles.screenLoader}>
          <CustomLoading />
        </View>
      ) : (
        <View style={styles.container}>
          {/* SOS Button */}
          <TouchableOpacity style={styles.sosButton} onPress={handleSOSPress}>
            <CustomText style={styles.sosButtonText}>SOS</CustomText>
          </TouchableOpacity>

          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={{
                latitude: normalizedTrip?.delivery?.latitude || 31.9591986,
                longitude: normalizedTrip?.delivery?.longitude || 35.9180368,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              showsUserLocation={false}
              showsMyLocationButton={false}
              // showsTraffic={true}
            >
              {driverLocation.latitude && driverLocation.longitude && (
                <Marker
                  coordinate={{
                    latitude: driverLocation.latitude,
                    longitude: driverLocation.longitude,
                  }}
                  title="Driver Location"
                >
                  <View style={styles.deliveryMarker}>
                    <Icon name="car-sport-outline" size={24} color="#FFFFFF" />
                  </View>
                </Marker>
              )}

              {normalizedTrip?.delivery?.latitude &&
                normalizedTrip?.delivery?.longitude && (
                  <Marker
                    coordinate={{
                      latitude: normalizedTrip?.delivery?.latitude,
                      longitude: normalizedTrip?.delivery?.longitude,
                    }}
                    title="Dropoff Location"
                    description={normalizedTrip?.delivery?.address}
                  >
                    <View style={styles.pickupMarker}>
                      <Icon name="location-outline" size={24} color="#FFFFFF" />
                    </View>
                  </Marker>
                )}

              {driverLocation.latitude &&
                driverLocation.longitude &&
                normalizedTrip?.delivery?.latitude &&
                normalizedTrip?.delivery?.longitude && (
                  <MapViewDirections
                    origin={{
                      latitude: driverLocation.latitude,
                      longitude: driverLocation.longitude,
                    }}
                    destination={{
                      latitude: normalizedTrip?.delivery?.latitude,
                      longitude: normalizedTrip?.delivery?.longitude,
                    }}
                    apikey={google_key}
                    strokeWidth={5}
                    strokeColor={colors.primary}
                    onError={errorMessage => {
                      console.log('MapViewDirections Error: ', errorMessage);
                    }}
                  />
                )}
            </MapView>
          </View>

          <View style={styles.tripCard}>
            <View style={styles.locationContainer}>
              <View>
                <View style={styles.locationSection}>
                  <CustomText style={styles.locationLabel}>
                    {t('trip.activeTrip.pickupLocation')}
                  </CustomText>
                  <CustomText style={styles.locationAddress}>
                    {normalizedTrip?.pickup?.address}
                  </CustomText>
                </View>

                <View style={styles.locationSection}>
                  <CustomText style={styles.locationLabel}>
                    {t('trip.activeTrip.deliveryDestination')}
                  </CustomText>
                  <CustomText style={styles.locationAddress}>
                    {normalizedTrip?.delivery?.address}
                  </CustomText>
                </View>
              </View>
              <TouchableOpacity
                style={styles.getLocationButton}
                onPress={() => openGoogleMaps(normalizedTrip?.delivery)}
                disabled={!isValidCoordinate(normalizedTrip?.delivery)}
              >
                <Icon name="location-outline" size={24} color="#FFFFFF" />
                <CustomText style={styles.getLocationText}>
                  {t('trip.tripDetails.getLocation')}
                </CustomText>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.endTripContainer}>
            <CustomButton
              title={t('trip.activeTrip.endTrip')}
              onPress={handleEndTrip}
              style={styles.endTripButton}
              loading={isLoading2}
              disabled={isLoading || !tripId}
            />
          </View>
        </View>
      )}
      <TripSummaryModal
        visible={showTripSummaryModal}
        onClose={handleCloseTripSummaryModal}
        tripData={tripData}
      />

      {/* SOS Modal */}
      <Modal
        visible={showSOSModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSOSModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sosModalContainer}>
            <View style={styles.sosModalHeader}>
              <Icon name="warning-outline" size={40} color={colors.error} />
              <CustomText style={styles.sosModalTitle}>
                {t('trip.sos.title')}
              </CustomText>
              <CustomText style={styles.sosModalSubtitle}>
                {t('trip.sos.subtitle')}
              </CustomText>
            </View>

            <TouchableOpacity
              style={styles.sosOptionButton}
              onPress={handleEmergencyCall}
            >
              <View style={styles.sosOptionIcon}>
                <Icon name="call-outline" size={28} color="#FFFFFF" />
              </View>
              <View style={styles.sosOptionTextContainer}>
                <CustomText style={styles.sosOptionTitle}>
                  {t('trip.sos.emergency')}
                </CustomText>
                <CustomText style={styles.sosOptionDesc}>
                  {t('trip.sos.emergencyDesc')}
                </CustomText>
              </View>
              <Icon name="chevron-forward" size={24} color={colors.gray} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sosOptionButton}
              onPress={handleSupportCall}
            >
              <View style={[styles.sosOptionIcon, { backgroundColor: colors.primary }]}>
                <Icon name="headset-outline" size={28} color="#FFFFFF" />
              </View>
              <View style={styles.sosOptionTextContainer}>
                <CustomText style={styles.sosOptionTitle}>
                  {t('trip.sos.support')}
                </CustomText>
                <CustomText style={styles.sosOptionDesc}>
                  {t('trip.sos.supportDesc')}
                </CustomText>
              </View>
              <Icon name="chevron-forward" size={24} color={colors.gray} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sosCancelButton}
              onPress={() => setShowSOSModal(false)}
            >
              <CustomText style={styles.sosCancelText}>
                {t('trip.sos.cancel')}
              </CustomText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    paddingTop: scale(10),
    paddingBottom: scale(5),
  },
  timeText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#000',
  },
  statusIcons: {
    flexDirection: 'row',
    gap: scale(5),
  },
  statusIcon: {
    fontSize: fontScale(14),
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  pickupMarker: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: scale(3),
    borderColor: '#FFFFFF',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  deliveryMarker: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: scale(3),
    borderColor: '#FFFFFF',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  markerText: {
    fontSize: fontScale(20),
  },
  notificationBell: {
    position: 'absolute',
    top: scale(20),
    right: scale(20),
    width: scale(45),
    height: scale(45),
    borderRadius: scale(22.5),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  bellIcon: {
    fontSize: fontScale(20),
  },
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: scale(20),
    borderTopRightRadius: scale(20),
    padding: scale(20),
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  avatarContainer: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(15),
  },
  avatarText: {
    fontSize: fontScale(24),
    color: '#FFFFFF',
  },
  senderDetails: {
    flex: 1,
  },
  senderName: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
    marginBottom: scale(2),
  },
  getLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: scale(10),
    paddingVertical: scale(8),
    borderRadius: scale(15),
    width: 90,
  },
  locationIcon: {
    fontSize: fontScale(16),
    marginRight: scale(5),
  },
  getLocationText: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#FFFFFF',
  },
  locationSection: {
    marginBottom: scale(15),
    width: scale(170)
  },
  locationLabel: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.primary,
    marginBottom: scale(5),
  },
  locationAddress: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Regular',
    color: '#000',
    marginBottom: scale(2),
  },
  locationDetails: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
  },
  endTripContainer: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(15),
    backgroundColor: '#FFFFFF',
  },
  endTripButton: {
    backgroundColor: colors.primary,
    borderRadius: scale(15),
    paddingVertical: scale(18),
  },
  screenLoader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  sosButton: {
    position: 'absolute',
    top: scale(20),
    left: scale(20),
    width: scale(60),
    height: scale(60),
    borderRadius: scale(30),
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    elevation: 8,
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  sosButtonText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-ExtraBold',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  sosModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: scale(25),
    width: '100%',
    maxWidth: scale(340),
  },
  sosModalHeader: {
    alignItems: 'center',
    marginBottom: scale(25),
  },
  sosModalTitle: {
    fontSize: fontScale(22),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.error,
    marginTop: scale(10),
  },
  sosModalSubtitle: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
    marginTop: scale(5),
    textAlign: 'center',
  },
  sosOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: scale(15),
    borderRadius: scale(15),
    marginBottom: scale(12),
  },
  sosOptionIcon: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(15),
  },
  sosOptionTextContainer: {
    flex: 1,
  },
  sosOptionTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#000',
  },
  sosOptionDesc: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
  },
  sosCancelButton: {
    alignItems: 'center',
    paddingVertical: scale(15),
    marginTop: scale(5),
  },
  sosCancelText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.gray,
  },
});

export default ActiveTrip;
