/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-alert */
/* eslint-disable react-native/no-inline-styles */
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ScrollView,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/Ionicons';
import MapViewDirections from 'react-native-maps-directions';
import { useFocusEffect } from '@react-navigation/native';

import { google_key } from '../../../hook/host';
import { colors } from '../../../assets/style/colors';
import { locationHelper } from '../../../assets/constants';
import { useAppTranslation } from '../../../context';
import {
  getStoreJsonData,
  storeJsonData,
} from '../../../assets/Storage/storage';
import {
  CustomButton,
  CustomText,
  CustomTextInput,
  Loading,
  PlacesAutocomplete,
} from '../../../components';
import {
  CreateTrip,
  getDistanceMatrixETA,
  getNearbyDriers,
  VehicleType,
} from '../../../hook/api';

const Home = ({ navigation, route }) => {
  const mapRef = useRef(null);
  const { location, startname2 } = locationHelper();
  const isMountedRef = useRef(true);

  const { t, currentLanguage } = useAppTranslation();

  const { DesLoc, DesName, PickLoc, PickName, type } = route.params || {};

  console.log('DesLoc', DesLoc);
  console.log('DesName', DesName);
  console.log('PickLoc', PickLoc);
  console.log('PickName', PickName);
  console.log('type', type);

  const [region, setRegion] = useState({
    latitude: 0,
    longitude: 0,
    latitudeDelta: 0.0028,
    longitudeDelta: 0.0028,
  });
  const [isRegionInitialized, setIsRegionInitialized] = useState(false);
  const [isScreenFocused, setIsScreenFocused] = useState(true);

  const [searchText, setSearchText] = useState('');
  const [pickupDetails, setPickupDetails] = useState(null);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [destinationDetails, setDestinationDetails] = useState(null);
  const [destinationLocation, setDestinationLocation] = useState(null);

  const [showPickupSearchModal, setShowPickupSearchModal] = useState(false);
  const [showDestinationSearchModal, setShowDestinationSearchModal] =
    useState(false);

  const [selectedVehicleType, setSelectedVehicleType] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cash');

  // const [couponCode, setCouponCode] = useState('');
  // const [couponStatus, setCouponStatus] = useState(null);
  // const [couponLoading, setCouponLoading] = useState(false);

  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [nearbyDriversPi, setNearbyDriversPi] = useState([]);

  const [distance_km, setdistance_km] = useState();
  const [duration_min, setduration_min] = useState();
  const [duration_text, setduration_text] = useState();
  const [distance_text, setdistance_text] = useState();
  const [distance_meters, setdistance_meters] = useState();
  const [duration_seconds, setduration_seconds] = useState();
  const [vehicleTypeResponse, setVehicleTypeResponse] = useState([]);
  const [vehicleTypeLoading, setVehicleTypeLoading] = useState(false);

  const [loading, setLoading] = useState(false);

  const [pickupHistory, setPickupHistory] = useState([]);
  const [destinationHistory, setDestinationHistory] = useState([]);

  useEffect(() => {
    if (location?.latitude && location?.longitude && !isRegionInitialized) {
      setRegion({
        latitude: location?.latitude,
        longitude: location?.longitude,
        latitudeDelta: 0.0028,
        longitudeDelta: 0.0028,
      });
      setIsRegionInitialized(true);
    }
  }, [location, isRegionInitialized]);

  useEffect(() => {
    setRegion({
      latitude: location?.latitude,
      longitude: location?.longitude,
      latitudeDelta: 0.0028,
      longitudeDelta: 0.0028,
    });
    if (pickupLocation) {
      nearbyD(pickupLocation, true);
    } else if (location) {
      nearbyD(location);
    }
  }, [location, pickupLocation]);

  useEffect(() => {
    if (pickupLocation && destinationLocation) {
      handleGetVehicleType();
    }
  }, [pickupLocation, destinationLocation]);

  useEffect(() => {
    if (type) {
      setPickupLocation(PickLoc);
      setPickupDetails(PickName);
      setDestinationLocation(DesLoc);
      setDestinationDetails(DesName);
    }
  }, [type]);

  // Reset modal states when screen comes into focus to prevent addViewAt errors
  useFocusEffect(
    React.useCallback(() => {
      getHistory();
      // Mark screen as focused and reset modal states
      setIsScreenFocused(true);
      setShowPickupSearchModal(false);
      setShowDestinationSearchModal(false);
      setSearchText('');

      // Cleanup function when screen loses focus
      return () => {
        setIsScreenFocused(false);
        setShowPickupSearchModal(false);
        setShowDestinationSearchModal(false);
        setSearchText('');
        // Clear any pending timeouts or async operations
        if (mapRef.current) {
          mapRef.current = null;
        }
      };
    }, []),
  );

  useEffect(() => {
    getHistory();
    return () => {
      isMountedRef.current = false;
      setShowPickupSearchModal(false);
      setShowDestinationSearchModal(false);
      setSearchText('');
    };
  }, []);

  const nearbyD = async (loc, pickup) => {
    console.log('calling getNearbyDriers with:', loc);
    try {
      const response = await getNearbyDriers(loc);
      console.log('nearby drivers response:', response);

      if (response?.status && response?.drivers) {
        if (pickup) {
          setNearbyDriversPi(response.drivers);
        } else {
          setNearbyDrivers(response.drivers);
        }
      } else {
        console.log('No drivers returned');
      }
    } catch (error) {
      console.log('handle error', error);
    }
  };

  const getHistory = async () => {
    const jsonValue1 = await getStoreJsonData('pickupHistory');
    setPickupHistory(jsonValue1);
    console.log('pickupHistory', pickupHistory);
    const jsonValue = await getStoreJsonData('destinationHistory');
    setDestinationHistory(jsonValue);
    console.log('destinationHistory', destinationHistory);
  };

  const refreshCurrentLocation = () => {
    if (mapRef.current && location?.latitude && location?.longitude) {
      const currentRegion = {
        latitude: location?.latitude,
        longitude: location?.longitude,
        latitudeDelta: 0.0028,
        longitudeDelta: 0.0028,
      };
      mapRef.current.animateToRegion(currentRegion, 1000);
      setRegion(currentRegion);
    }
  };

  const handleLocationSelect = item => {
    if (!isMountedRef.current || !isScreenFocused) return;

    const locationData = {
      latitude: item?.latitude,
      longitude: item?.longitude,
    };

    if (showDestinationSearchModal || type === 'destination') {
      setDestinationLocation(locationData);
      setDestinationDetails(item);
      if (!pickupDetails) {
        setPickupDetails({
          address: startname2,
          latitude: location?.latitude,
          longitude: location?.longitude,
        });
        setPickupLocation({
          latitude: location?.latitude,
          longitude: location?.longitude,
        });
      }
      setShowDestinationSearchModal(false);
      if (pickupLocation) {
        setRegion({
          latitude: (location.latitude + item?.latitude) / 2,
          longitude: (location?.longitude + item?.longitude) / 2,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }
    } else if (showPickupSearchModal) {
      setPickupLocation(locationData);
      setPickupDetails(item);
      setShowPickupSearchModal(false);
      if (destinationLocation) {
        setRegion({
          latitude: (item?.latitude + destinationLocation.latitude) / 2,
          longitude: (item?.longitude + destinationLocation?.longitude) / 2,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }
    }
    setSearchText('');
  };

  const handleFinalConfirm = async () => {
    if (!selectedVehicleType) {
      alert(t('app.home.pleaseSelectVehicle'));
      return;
    }
    if (!destinationDetails || !pickupDetails) {
      alert(t('app.home.pleaseSetLocations'));
      return;
    }

    // if (couponStatus?.color === 'red') {
    //   setCouponCode('');
    // }

    const jsonValue1 = await getStoreJsonData('pickupHistory');
    const historypickup = Array.isArray(jsonValue1) ? jsonValue1 : [];
    const updatedpickup = [
      pickupDetails,
      ...historypickup.filter(item => item.address !== pickupDetails.address),
    ].slice(0, 10);

    const jsonValue = await getStoreJsonData('destinationHistory');
    const historydestination = Array.isArray(jsonValue) ? jsonValue : [];
    const updateddestination = [
      destinationDetails,
      ...historydestination.filter(
        item => item.address !== destinationDetails.address,
      ),
    ].slice(0, 10);

    try {
      setLoading(true);
      const response = await CreateTrip(
        pickupDetails.latitude,
        pickupDetails.longitude,
        destinationDetails.latitude,
        destinationDetails.longitude,
        pickupDetails.address,
        destinationDetails.address,
        selectedVehicleType.id,
        selectedVehicleType.price_USD,
        selectedVehicleType.meta?.total_before_discount_USD,
        selectedPaymentMethod,
        distance_meters,
        distance_km,
        distance_text,
        duration_seconds,
        duration_min,
        duration_text,
      );
      if (response) {
        console.log('response in handleFinalConfirm', response);
        await storeJsonData('tripId', response.trip_id);
        await storeJsonData('paymentMethod', selectedPaymentMethod);
        await storeJsonData('pickupHistory', updatedpickup);
        await storeJsonData('destinationHistory', updateddestination);

        if (selectedPaymentMethod === 'card' && response?.payment?.checkout_url) {
          navigation.navigate('Payment', {
            checkoutUrl: response.payment.checkout_url,
            tripId: response.trip_id,
            paymentMethod: selectedPaymentMethod,
          });
        } else {
          navigation.navigate('Searching', {
            tripId: response.trip_id,
            paymentMethod: selectedPaymentMethod,
          });
        }
      }
    } catch (error) {
      console.log('error in handleFinalConfirm', error);
    } finally {
      setLoading(false);
    }
  };

  const changePickupLocation = () => {
    if (!isMountedRef.current || !isScreenFocused) return;
    setShowPickupSearchModal(true);
    setPickupLocation(null);
    setPickupDetails(null);
  };

  const changeDestinationLocation = () => {
    console.log('changeDestinationLocation');
    if (!isMountedRef.current || !isScreenFocused) return;
    setShowDestinationSearchModal(true);
    setDestinationLocation(null);
    setDestinationDetails(null);
    if (!pickupDetails) {
      setPickupDetails({
        address: startname2,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      setPickupLocation({
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
    }
  };

  const getBearing = (startLat, startLng, destLat, destLng) => {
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

  const handleGetVehicleType = async () => {
    if (pickupLocation && destinationLocation) {
      setVehicleTypeLoading(true);
      try {
        const response = await getDistanceMatrixETA(
          pickupLocation,
          destinationLocation,
        );
        console.log('response1 in handleGetVehicleType', response);
        if (response) {
          setdistance_meters(response.distance_meters);
          setdistance_km(response.distance_km);
          setdistance_text(response.distance_text);
          setduration_seconds(response.duration_seconds);
          setduration_min(response.duration_min);
          setduration_text(response.duration_text);
          if (Math.round(response.eta_minutes) > 0) {
            try {
              const response2 = await VehicleType(
                pickupLocation?.latitude,
                pickupLocation?.longitude,
                destinationLocation?.latitude,
                destinationLocation?.longitude,
                '',
                Math.round(response.eta_minutes),
                response.distance_km,
              );
              if (response2) {
                setVehicleTypeResponse(response2?.vehicle_types);
                console.log('response2 in handleGetVehicleType', response2);
              }
            } catch (error) {
              console.log('error in handleGetVehicleType 2', error);
            }
          } else {
            alert(t('app.home.error') + ' ' + t('app.home.ETA_error'));
          }
        }
      } catch (error) {
        console.log('error in handleGetVehicleType 1', error);
      } finally {
        setVehicleTypeLoading(false);
      }
    }
  };

  // const applyCoupon = async code => {
  //   setCouponLoading(true);
  //   setCouponStatus(null);
  //   try {
  //     const response = await getDistanceMatrixETA(
  //       location,
  //       destinationLocation,
  //     );
  //     console.log('response1 in handlePickupConfirm', response);
  //     if (response) {
  //       setdistance_meters(response.distance_meters);
  //       setdistance_km(response.distance_km);
  //       setdistance_text(response.distance_text);
  //       setduration_seconds(response.duration_seconds);
  //       setduration_min(response.duration_min);
  //       setduration_text(response.duration_text);
  //       try {
  //         const response2 = await VehicleType(
  //           location.latitude,
  //           location.longitude,
  //           destinationLocation.latitude,
  //           destinationLocation.longitude,
  //           code,
  //           Math.round(response.eta_minutes),
  //           response.distance_km,
  //         );
  //         if (response2) {
  //           setVehicleTypeResponse(response2?.vehicle_types);
  //           if (response2?.vehicle_types[0]?.meta?.coupon_applied === true) {
  //             setCouponStatus({
  //               text: t('home.couponApplied'),
  //               color: 'green',
  //             });
  //           } else {
  //             setCouponStatus({
  //               text: t('home.couponNotApplied'),
  //               color: 'red',
  //             });
  //             setCouponCode('');
  //           }
  //           console.log('response2 in handlePickupConfirm', response2);
  //         }
  //       } catch (error) {
  //         setCouponCode('');
  //         console.log('error in applyCoupon', error);
  //       }
  //     }
  //   } catch (error) {
  //     console.log('error in applyCoupon', error);
  //   } finally {
  //     setCouponLoading(false);
  //   }
  // };

  console.log('vehicle',selectedVehicleType);
  

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar hidden />
      {isScreenFocused &&
      isRegionInitialized &&
      location &&
      region?.latitude &&
      region?.longitude &&
      region.latitude !== 0 &&
      region.longitude !== 0 ? (
        <View style={styles.container}>
          {/* Map */}

          <MapView
            provider={MapView.PROVIDER_GOOGLE}
            style={styles.map}
            region={region}
            ref={mapRef}
            showsUserLocation={true}
            showsMyLocationButton={true}
            onRegionChangeComplete={newRegion => {
              const latDiff = Math.abs(newRegion.latitude - region.latitude);
              const lngDiff = Math.abs(newRegion.longitude - region.longitude);
              const latDeltaDiff = Math.abs(
                newRegion.latitudeDelta - region.latitudeDelta,
              );
              const lngDeltaDiff = Math.abs(
                newRegion.longitudeDelta - region.longitudeDelta,
              );

              if (
                (latDiff > 0.0001 ||
                  lngDiff > 0.0001 ||
                  latDeltaDiff > 0.0001 ||
                  lngDeltaDiff > 0.0001) &&
                isRegionInitialized
              ) {
                setRegion(newRegion);
              }
            }}
          >
            {/* Destination Marker */}
            {destinationLocation && (
              <Marker
                coordinate={destinationLocation}
                pinColor="red"
                title={t('app.home.destination')}
              />
            )}

            {/* Pickup Marker */}
            {pickupLocation && (
              <Marker
                coordinate={pickupLocation}
                pinColor="green"
                title={t('app.home.pickup')}
              />
            )}

            {/* Current Location */}
            {location && !destinationLocation && !pickupLocation && (
              <>
                <Circle
                  center={{
                    latitude: location?.latitude,
                    longitude: location?.longitude,
                  }}
                  radius={100}
                  strokeColor={`${colors.primary}30`}
                  fillColor={`${colors.primary}30`}
                />
                <Circle
                  center={{
                    latitude: location?.latitude,
                    longitude: location?.longitude,
                  }}
                  radius={200}
                  strokeColor={`${colors.primary}30`}
                  fillColor={`${colors.primary}30`}
                />
              </>
            )}

            {/* Nearby Drivers */}
            {pickupLocation ? (
              <>
                {nearbyDriversPi.map((driver, index) => (
                  <Marker
                    key={`driver-${driver.driver_id}-${index}`}
                    coordinate={{
                      latitude: driver.lat,
                      longitude: driver.long,
                    }}
                    title={`Driver ${driver.driver_id}`}
                    rotation={getBearing(
                      driver.lat,
                      driver.long,
                      region.latitude,
                      region.longitude,
                    )}
                  >
                    {/* <CustomText size={24}>🚗</CustomText> */}
                    <Image
                      source={require('../../../assets/images/car.png')}
                      style={{ width: 45, height: 25 }}
                    />
                  </Marker>
                ))}
              </>
            ) : (
              <>
                {nearbyDrivers.map((driver, index) => (
                  <Marker
                    key={`driver-${driver.driver_id}-${index}`}
                    coordinate={{
                      latitude: driver.lat,
                      longitude: driver.long,
                    }}
                    title={`Driver ${driver.driver_id}`}
                    rotation={getBearing(
                      driver.lat,
                      driver.long,
                      region.latitude,
                      region.longitude,
                    )}
                  >
                    {/* <CustomText size={24}>🚗</CustomText> */}
                    <Image
                      source={require('../../../assets/images/car.png')}
                      style={{ width: 45, height: 25 }}
                    />
                  </Marker>
                ))}
              </>
            )}

            {/* Route */}
            {pickupLocation && destinationLocation && (
              <MapViewDirections
                origin={pickupLocation}
                destination={destinationLocation}
                apikey={google_key}
                strokeWidth={5}
                strokeColor={colors.primary}
              />
            )}
          </MapView>

          {/* Top Icons */}
          <View style={styles.topIcons}>
            <TouchableOpacity
              style={styles.iconBox}
              onPress={() => navigation.openDrawer()}
            >
              <Icon name="menu" size={30} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBox}
              onPress={refreshCurrentLocation}
            >
              <Icon name="locate" size={30} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Destination Search Modal */}
          {isScreenFocused && showDestinationSearchModal && (
            <View key="destination-modal" style={styles.searchModal}>
              <View style={styles.searchModalHeader}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => setShowDestinationSearchModal(false)}
                >
                  <Icon name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <CustomText variant="h3" style={styles.searchModalTitle}>
                  {t('app.home.destinationLocation')}
                </CustomText>
              </View>

              <View style={styles.searchModalContent}>
                <PlacesAutocomplete
                  key={`destination-search-${isScreenFocused}-${showDestinationSearchModal}`}
                  placeholder={t('app.home.searchDestination')}
                  value={searchText}
                  onChangeText={setSearchText}
                  onPlaceSelect={place => {
                    if (isMountedRef.current && isScreenFocused) {
                      handleLocationSelect(place);
                      setShowDestinationSearchModal(false);
                    }
                  }}
                  style={styles.searchInput}
                  apiKey={google_key}
                  language={currentLanguage === 'ar' ? 'ar' : 'en'}
                  country="jo"
                  debounceMs={300}
                />

                <CustomButton
                  title={t('app.home.chooseFromMap')}
                  onPress={() =>
                    navigation.navigate('LocationPicker', {
                      type: 'destination',
                      pickupDetails,
                      pickupLocation,
                    })
                  }
                  icon={<Icon name="location-outline" size={20} color="#666" />}
                  style={styles.useCurrentLocationButton}
                />

                <CustomText style={styles.historyLabel}>
                  {t('app.home.recentDestinations')}
                </CustomText>
                <FlatList
                  data={destinationHistory}
                  keyExtractor={(item, index) => index.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.historyItem}
                      onPress={() => handleLocationSelect(item)}
                    >
                      <Icon name="location-outline" size={20} color="#666" />
                      <CustomText style={styles.historyText}>
                        {item?.address}
                      </CustomText>
                    </TouchableOpacity>
                  )}
                />
              </View>
            </View>
          )}

          {/* Pickup Search Modal */}
          {isScreenFocused && showPickupSearchModal && (
            <View key="pickup-modal" style={styles.searchModal}>
              <View style={styles.searchModalHeader}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => setShowPickupSearchModal(false)}
                >
                  <Icon name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <CustomText variant="h3" style={styles.searchModalTitle}>
                  {t('app.home.pickupLocation')}
                </CustomText>
              </View>

              <View style={styles.searchModalContent}>
                <PlacesAutocomplete
                  key={`pickup-search-${isScreenFocused}-${showPickupSearchModal}`}
                  placeholder={t('app.home.searchPickup')}
                  value={searchText}
                  onChangeText={setSearchText}
                  onPlaceSelect={place => {
                    if (isMountedRef.current && isScreenFocused) {
                      handleLocationSelect(place);
                      setShowPickupSearchModal(false);
                    }
                  }}
                  style={styles.searchInput}
                  apiKey={google_key}
                  language={currentLanguage === 'ar' ? 'ar' : 'en'}
                  country="jo"
                  debounceMs={300}
                />

                <CustomButton
                  title={t('app.home.chooseFromMap')}
                  onPress={() =>
                    navigation.navigate('LocationPicker', {
                      type: 'pickup',
                      destinationDetails,
                      destinationLocation,
                    })
                  }
                  icon={<Icon name="location-outline" size={20} color="#666" />}
                  style={styles.useCurrentLocationButton}
                />

                <CustomText style={styles.historyLabel}>
                  {t('app.home.recentPickups')}
                </CustomText>
                <FlatList
                  data={pickupHistory}
                  keyExtractor={(item, index) => index.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.historyItem}
                      onPress={() => handleLocationSelect(item)}
                    >
                      <Icon name="location-outline" size={20} color="#666" />
                      <CustomText style={styles.historyText}>
                        {item?.address}
                      </CustomText>
                    </TouchableOpacity>
                  )}
                />
              </View>
            </View>
          )}

          {/* Transport Selection Popup */}
          <View style={styles.transportPopup}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Pickup Location */}
              <View style={styles.locationSection}>
                <TouchableOpacity
                  style={styles.locationRow}
                  onPress={changePickupLocation}
                >
                  <View
                    style={[
                      styles.locationIcon,
                      { backgroundColor: `${colors.primary}10` },
                    ]}
                  >
                    <Icon
                      name="location-outline"
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                  {pickupDetails ? (
                    <View style={styles.locationTextContainer}>
                      <CustomText
                        style={styles.locationAddress}
                        numberOfLines={1}
                      >
                        {pickupDetails?.address}
                      </CustomText>
                    </View>
                  ) : (
                    <CustomText style={styles.locationTitle}>
                      {startname2 ? startname2 : t('app.home.startingLocation')}
                    </CustomText>
                  )}
                  <TouchableOpacity
                    style={styles.changeButton}
                    onPress={changePickupLocation}
                  >
                    <Icon name="create-outline" size={16} color="#000" />
                    <CustomText style={styles.changeText}>
                      {t('app.home.change')}
                    </CustomText>
                  </TouchableOpacity>
                </TouchableOpacity>
              </View>

              {/* Destination Location */}
              <View style={styles.locationSection}>
                <TouchableOpacity
                  style={styles.locationRow}
                  onPress={changeDestinationLocation}
                >
                  <View
                    style={[
                      styles.locationIcon,
                      { backgroundColor: `${colors.primary}10` },
                    ]}
                  >
                    <Icon name="location-outline" size={20} color="#666" />
                  </View>
                  {destinationDetails ? (
                    <View style={styles.locationTextContainer}>
                      <CustomText
                        style={styles.locationAddress}
                        numberOfLines={1}
                      >
                        {destinationDetails.address}
                      </CustomText>
                    </View>
                  ) : (
                    <CustomText style={styles.locationTitle}>
                      {t('app.home.destinationLocation')}
                    </CustomText>
                  )}
                  <TouchableOpacity
                    style={styles.changeButton}
                    onPress={changeDestinationLocation}
                  >
                    <Icon name="create-outline" size={16} color="#000" />
                    <CustomText style={styles.changeText}>
                      {t('app.home.change')}
                    </CustomText>
                  </TouchableOpacity>
                </TouchableOpacity>
              </View>

              {/* Vehicle Selection */}
              {pickupLocation && destinationLocation && (
                <>
                  {vehicleTypeResponse.length > 0 && !vehicleTypeLoading ? (
                    <View style={styles.vehicleSection}>
                      <View style={styles.vehicleOptions}>
                        {vehicleTypeResponse.map(item => (
                          <TouchableOpacity
                            key={item?.id}
                            style={[
                              styles.vehicleOption,
                              selectedVehicleType?.id === item?.id &&
                                styles.selectedVehicle,
                            ]}
                            onPress={() => setSelectedVehicleType(item)}
                          >
                            <Image
                              source={{ uri: item?.avatar }}
                              style={{ width: 45, height: 25 }}
                            />
                            <CustomText style={styles.vehicleText}>
                              {item?.name}
                              {'\n'}
                              {item?.price.toFixed(2)} {t('app.currency')}
                            </CustomText>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <Loading />
                  )}

                  {/* Coupon */}
                  {/*<View style={{ marginBottom: 15 }}>
                    <View style={styles.couponContainer}>
                      <CustomTextInput
                        placeholder={t('app.home.enterCouponCode')}
                        value={couponCode}
                        onChangeText={setCouponCode}
                        style={styles.couponInput}
                      />
                      <TouchableOpacity
                        style={styles.couponButton}
                        onPress={() => applyCoupon(couponCode)}
                        disabled={couponLoading}
                      >
                        {couponLoading ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.white}
                          />
                        ) : (
                          <CustomText style={styles.couponButtonText}>
                            {t('app.home.apply')}
                          </CustomText>
                        )}
                      </TouchableOpacity>
                    </View>
                    {couponStatus && (
                      <CustomText
                        align="center"
                        size={12}
                        style={{ color: couponStatus?.color }}
                      >
                        {couponStatus?.text}
                      </CustomText>
                    )}
                  </View>*/}

                  {/* Payment Methods */}
                  <View style={styles.paymentSection}>
                    <View style={styles.paymentOptions}>
                      <TouchableOpacity
                        style={[
                          styles.paymentOption,
                          selectedPaymentMethod === 'cash' &&
                            styles.selectedPayment,
                        ]}
                        onPress={() => setSelectedPaymentMethod('cash')}
                      >
                        <Icon name="cash-outline" size={20} color="#4CAF50" />
                        <CustomText style={styles.paymentText}>
                          {t('app.home.paymentMethods.cash')}
                        </CustomText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.paymentOption,
                          selectedPaymentMethod === 'card' &&
                            styles.selectedPayment,
                        ]}
                        onPress={() => setSelectedPaymentMethod('card')}
                      >
                        <Icon name="card-outline" size={20} color="#4CAF50" />
                        <CustomText style={styles.paymentText}>
                          {t('app.home.paymentMethods.card')}
                        </CustomText>
                      </TouchableOpacity>

                      {/* <TouchableOpacity
                        style={[
                          styles.paymentOption,
                          selectedPaymentMethod === 'wallet' &&
                            styles.selectedPayment,
                        ]}
                        onPress={() => setSelectedPaymentMethod('wallet')}
                      >
                        <Icon name="wallet-outline" size={20} color="#FF9800" />
                        <CustomText style={styles.paymentText}>
                          {t('app.home.paymentMethods.wallet')}
                        </CustomText>
                      </TouchableOpacity> */}
                    </View>
                  </View>

                  {/* Confirm Button */}
                  <CustomButton
                    title={t('app.home.confirmPickup')}
                    onPress={handleFinalConfirm}
                    style={styles.confirmButton}
                    textStyle={{ fontSize: 14 }}
                    loading={loading}
                  />
                </>
              )}
            </ScrollView>
          </View>
        </View>
      ) : (
        <CustomText align="center" style={{ marginTop: 50 }}>
          {t('app.home.loadingMap')}
        </CustomText>
      )}
    </KeyboardAvoidingView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  topIcons: {
    position: 'absolute',
    top: 60,
    left: 20,
    flexDirection: 'row',
    gap: 10,
  },
  iconBox: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 50,
    elevation: 3,
  },
  marker: {
    backgroundColor: colors.primary,
    padding: 10,
    borderRadius: 20,
  },
  searchModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    zIndex: 200,
  },
  searchModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  searchModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  searchModalContent: {
    flex: 1,
    padding: 20,
  },
  searchInput: {
    marginBottom: 20,
  },
  historyLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#000',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  historyText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#333',
  },
  transportPopup: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    width: '100%',
    maxHeight: '55%',
  },
  locationSection: {
    marginBottom: 10,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
    height: 45,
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
  locationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  locationAddress: {
    fontSize: 14,
    color: '#666',
  },
  changeButton: {
    alignItems: 'center',
    marginLeft: 8,
  },
  changeText: {
    fontSize: 12,
    color: '#000',
    marginTop: 2,
  },
  vehicleSection: {
    marginBottom: 15,
  },
  vehicleOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vehicleOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  selectedVehicle: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  vehicleText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#000',
    textAlign: 'center',
    marginTop: 5,
  },
  couponContainer: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  couponInput: {
    flex: 1,
    marginRight: 10,
    marginBottom: 0,
  },
  couponButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  couponButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  paymentSection: {
    marginBottom: 15,
  },
  paymentOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  paymentOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 10,
    marginHorizontal: 4,
    alignItems: 'center',
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  selectedPayment: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  paymentText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#000',
    marginLeft: 5,
  },
  confirmButton: {
    backgroundColor: '#333',
    height: 42,
    paddingVertical: 2,
  },
  // GooglePlacesAutocomplete styles
  googlePlacesContainer: {
    flex: 0,
    marginBottom: 15,
  },
  googlePlacesInputContainer: {
    backgroundColor: '#FFF',
    borderRadius: 30,
    paddingHorizontal: 15,
    marginBottom: 15,
    minHeight: 55,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  googlePlacesInput: {
    fontSize: 16,
    color: '#333',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: 'transparent',
  },
  googlePlacesList: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginTop: 5,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    maxHeight: 200,
  },
  googlePlacesRow: {
    backgroundColor: '#FFF',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  googlePlacesDescription: {
    fontSize: 14,
    color: '#333',
  },
  googlePlacesPoweredContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginTop: 5,
    padding: 10,
    alignItems: 'center',
  },
});
