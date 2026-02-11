/* eslint-disable react-native/no-inline-styles */
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import {
  MainContainer,
  CustomText,
  CustomSwitch,
  CustomLoading,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { useAppTranslation } from '../../../context/useTranslation';
import { DailyInfo, Online, Status } from '../../../hook/api';

const DEFAULT_REGION_DELTA = 0.01;

const Home = () => {
  const mapRef = useRef(null);
  const [mapKey, setMapKey] = useState(0);
  const [isOnline, setIsOnline] = useState(false);
  const [location, setLocation] = useState(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [region, setRegion] = useState(null);
  const [isRegionChanging, setIsRegionChanging] = useState(false);
  const [subscribe, setSubscribe] = useState(false);
  const [checking, setChecking] = useState(true);
  const [daily, setDaily] = useState(null);

  const { t } = useAppTranslation();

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

  const getdata = async () => {
    try {
      const response = await DailyInfo();
      console.log('DailyInfo::', response);
      setDaily(response);
    } catch (error) {
      console.log('error', error);
    }
  };

  const getData = async () => {
    setChecking(true);
    try {
      const response = await Status();
      console.log('Status::', response?.is_online);
      setIsOnline(response?.is_online);
      setSubscribe(response?.has_active_subscription);
    } catch (error) {
      console.log('error', error);
    } finally {
      setChecking(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (isMapReady) {
        setMapKey(prev => prev + 1);
        getdata();
        getData();
      }
    }, [isMapReady]),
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

        if (isMapReady) {
          const nextRegion = createRegionFromCoordinate(currentLocation);
          if (nextRegion) {
            setRegion(nextRegion);
          }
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
  }, [createRegionFromCoordinate, isMapReady]);

  useEffect(() => {
    const initializeLocation = async () => {
      const hasPermission = await requestLocationPermission();
      if (hasPermission) {
        getCurrentLocation();
      }
    };
    initializeLocation();
  }, [getCurrentLocation]);

  useEffect(() => {
    if (!isMapReady || isValidRegion(region)) {
      return;
    }

    if (isValidCoordinate(location)) {
      const nextRegion = createRegionFromCoordinate(location);
      if (nextRegion) {
        setRegion(nextRegion);
      }
    }
  }, [
    createRegionFromCoordinate,
    isMapReady,
    isValidCoordinate,
    isValidRegion,
    location,
    region,
  ]);

  const toggleOnlineStatus = async () => {
    if (!isOnline && !isValidCoordinate(location)) {
      Alert.alert('Location Required', 'Please enable location to go online');
      return;
    }

    let status;

    if (isOnline) {
      status = 'go-offline';
    } else {
      status = 'go-online';
    }
    try {
      const response = await Online(status);
      console.log('Online::', response);
    } catch (error) {
      console.log('error :', error);
    }
    setIsOnline(!isOnline);
  };

  const memoizedRegion = useMemo(
    () => (region ? { ...region } : null),
    [region],
  );

  const mapRegionProps = useMemo(() => {
    if (!memoizedRegion || !isValidRegion(memoizedRegion)) {
      return {};
    }

    if (isMapReady) {
      return { region: memoizedRegion };
    }

    return { initialRegion: memoizedRegion };
  }, [isMapReady, isValidRegion, memoizedRegion]);

  const handleRegionChangeComplete = useCallback(
    newRegion => {
      if (!isMapReady || isRegionChanging || !isValidRegion(newRegion)) {
        return;
      }

      setRegion(newRegion);
    },
    [isMapReady, isRegionChanging, isValidRegion],
  );

  const handleMapReady = useCallback(() => {
    setIsMapReady(true);
  }, []);

  const refreshCurrentLocation = useCallback(() => {
    try {
      if (!isValidCoordinate(location)) {
        console.warn('Invalid location data');
        return;
      }

      setIsRegionChanging(true);

      const newRegion = createRegionFromCoordinate(location);

      if (!newRegion) {
        setIsRegionChanging(false);
        return;
      }

      setRegion(newRegion);

      if (mapRef.current) {
        mapRef.current.animateToRegion(newRegion, 1000);
      }

      setTimeout(() => {
        setIsRegionChanging(false);
      }, 1100);
    } catch (error) {
      console.error('Error refreshing location:', error);
      setIsRegionChanging(false);
    }
  }, [createRegionFromCoordinate, isValidCoordinate, location]);

  return (
    <MainContainer backgroundColor="#FFFFFF">
      {location && location?.latitude && location?.longitude ? (
        <View style={styles.container}>
          {!checking && subscribe && (
            <View style={styles.header}>
              <View style={styles.profitContent}>
                <CustomText
                  style={styles.profitLabel}
                  color="#FFFFFF"
                  align="center"
                >
                  {t('home.totalProfit')}
                </CustomText>
                <CustomText
                  style={styles.profitAmount}
                  color="#FFFFFF"
                  align="center"
                >
                  {daily?.earnings_today ? daily?.earnings_today : '0.00'}{' '}
                  {t('common.currency')}
                </CustomText>
              </View>
              <View style={styles.controlContent}>
                <CustomText
                  style={styles.controlLabel}
                  color="#FFFFFF"
                  align="center"
                >
                  {t('home.status')}
                </CustomText>
                <CustomSwitch
                  value={isOnline}
                  onValueChange={toggleOnlineStatus}
                  style={{ direction: 'ltr' }}
                />
              </View>
            </View>
          )}
          {!checking && !subscribe && (
            <View style={styles.subscribeHeader}>
              <View style={styles.subscribeContent}>
                <CustomText style={styles.subscribeLabel} color="#FFFFFF">
                  {t('home.subscribe')}
                </CustomText>
                <CustomText style={styles.subscribeText} color="#FFFFFF">
                  {t('home.step1')}
                </CustomText>
                <CustomText style={styles.subscribeText} color="#FFFFFF">
                  {t('home.step2')}
                </CustomText>
                <CustomText style={styles.subscribeText} color="#FFFFFF">
                  {t('home.step3')}
                </CustomText>
              </View>
            </View>
          )}

          <View style={styles.mapContainer}>
            <MapView
              key={`map_${mapKey}`}
              style={styles.map}
              ref={mapRef}
              provider={MapView.PROVIDER_GOOGLE}
              {...mapRegionProps}
              showsUserLocation={true}
              showsMyLocationButton={false}
              showsCompass={false}
              showsScale={false}
              showsBuildings={true}
              showsTraffic={true}
              showsIndoors={true}
              removeClippedSubviews={true}
              onRegionChangeComplete={handleRegionChangeComplete}
              onMapReady={handleMapReady}
            >
              {isOnline &&
                location &&
                location?.latitude &&
                location?.longitude && (
                  <>
                    <Circle
                      center={location}
                      radius={100}
                      strokeColor={colors.primary}
                      fillColor={`${colors.primary}20`}
                      strokeWidth={2}
                    />
                    <Circle
                      center={location}
                      radius={200}
                      strokeColor={colors.primary}
                      fillColor={`${colors.primary}10`}
                      strokeWidth={2}
                    />
                    <Circle
                      center={location}
                      radius={300}
                      strokeColor={colors.primary}
                      fillColor={`${colors.primary}05`}
                      strokeWidth={2}
                    />
                  </>
                )}
            </MapView>

            <TouchableOpacity
              style={styles.compassButton}
              onPress={getCurrentLocation}
            >
              <Icon name="location-on" size={20} color="#000" />
            </TouchableOpacity>
          </View>

          <View style={styles.topIcons}>
            <TouchableOpacity
              style={styles.iconBox}
              onPress={refreshCurrentLocation}
            >
              <Icon name="my-location" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <CustomLoading />
      )}
      {/* <LocationTracker driverId={DriverId} /> */}
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: colors.primary,
    paddingTop: scale(15),
    paddingBottom: scale(10),
    paddingHorizontal: scale(20),
    alignItems: 'center',
    position: 'absolute',
    bottom: scale(100),
    zIndex: 1000,
    width: scale(317),
    height: scale(100),
    alignSelf: 'center',
    borderRadius: scale(20),
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  profitContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profitLabel: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Medium',
    marginBottom: scale(5),
  },
  profitAmount: {
    fontSize: fontScale(28),
    fontFamily: 'BalooBhai2-Bold',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  customMarker: {
    width: scale(30),
    height: scale(30),
    borderRadius: scale(15),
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
  markerInner: {
    width: scale(12),
    height: scale(12),
    borderRadius: scale(6),
    backgroundColor: '#FFFFFF',
  },
  compassButton: {
    position: 'absolute',
    bottom: scale(20),
    right: scale(20),
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  compassIcon: {
    fontSize: fontScale(20),
  },
  controlSection: {
    position: 'absolute',
    bottom: scale(100),
    width: '100%',
    flexDirection: 'row',
    paddingHorizontal: scale(20),
    justifyContent: 'space-around',
  },
  testModalButton: {
    position: 'absolute',
    top: scale(100),
    right: scale(20),
    backgroundColor: '#FF6B35',
    paddingHorizontal: scale(15),
    paddingVertical: scale(10),
    borderRadius: scale(20),
  },
  testModalButtonText: {
    color: '#FFFFFF',
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
  },
  topIcons: {
    position: 'absolute',
    top: 60,
    right: 20,
    flexDirection: 'row',
    gap: 10,
  },
  iconBox: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 12,
    elevation: 3,
  },
  locateButton: {
    position: 'absolute',
    bottom: 180,
    right: 20,
  },
  subscribeHeader: {
    backgroundColor: colors.primary,
    paddingTop: scale(15),
    paddingBottom: scale(10),
    paddingHorizontal: scale(20),
    position: 'absolute',
    bottom: scale(400),
    zIndex: 1000,
    width: scale(317),
    alignSelf: 'center',
    borderRadius: scale(20),
  },
  subscribeContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeLabel: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Medium',
    marginBottom: scale(5),
  },
  subscribeText: {
    alignSelf: 'flex-start',
    marginHorizontal: scale(10),
  },
});

export default Home;
