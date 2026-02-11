/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  PermissionsAndroid,
  Platform,
  Alert,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import Icon from 'react-native-vector-icons/Ionicons';
import { google_key } from '../../../hook/host';
import { locationHelper } from '../../../assets/constants';
import Loading from '../../../components/Loading';
import { i18n } from '../../../assets/constants';
import { useAppTranslation } from '../../../context';

const LocationPicker = ({ navigation, route }) => {
  const { t } = useAppTranslation();
  const { location } = locationHelper();
  const {
    type,
    pickupDetails,
    pickupLocation,
    destinationDetails,
    destinationLocation,
  } = route.params || {};

  console.log('type :::', type);

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [startname, setStartname] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [initialRegion, setInitialRegion] = useState({
    ...location,
    latitudeDelta: 0.0028,
    longitudeDelta: 0.0028,
  });
  const watchPositionRef = React.useRef(null);

  useEffect(() => {
    requestLocationPermission();
  }, []);

  // Request location permission
  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: t('app.locationPicker.permissionTitle'),
            message: t('app.locationPicker.permissionMessage'),
            buttonNeutral: t('app.locationPicker.permissionAskLater'),
            buttonNegative: t('app.locationPicker.permissionDeny'),
            buttonPositive: t('app.locationPicker.permissionAllow'),
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          getCurrentLocation();
        } else {
          Alert.alert(
            t('app.locationPicker.permissionDeniedTitle'),
            t('app.locationPicker.permissionDeniedMessage'),
          );
        }
      } else {
        getCurrentLocation(); // iOS handles permissions separately
      }
    } catch (err) {
      console.warn(err);
    }
  };

  // Fetch current location and update initial region
  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        const locationData = { latitude, longitude };
        setCurrentLocation(locationData);
        setInitialRegion({
          ...initialRegion,
          latitude,
          longitude,
        });
      },
      error => {
        console.log(error.code, error.message);
        Alert.alert(
          t('app.locationPicker.errorTitle'),
          t('app.locationPicker.locationError'),
        );
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 },
    );
  };

  // Watch user's position in real-time
  useEffect(() => {
    if (Platform.OS === 'android') {
      PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ).then(granted => {
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          startWatchingPosition();
        }
      });
    } else {
      startWatchingPosition();
    }

    return () => {
      if (watchPositionRef.current) {
        Geolocation.clearWatch(watchPositionRef.current);
      }
    };
  }, []);

  const startWatchingPosition = () => {
    watchPositionRef.current = Geolocation.watchPosition(
      position => {
        const { latitude, longitude } = position.coords;
        const locationData = { latitude, longitude };
        setCurrentLocation(locationData);
        console.log('📍 Real-time location updated:', locationData);
      },
      error => {
        console.log('Watch position error:', error);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
        interval: 5000, // Check every 5 seconds
      },
    );
  };

  // Handle selecting a location from the map
  const handleMapPress = e => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });
    getLocationName(latitude, longitude);
  };

  // Get location name using Google Maps API
  const getLocationName = async (latitude, longitude) => {
    const requestOptions = {
      method: 'GET',
      redirect: 'follow',
    };
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&language=${i18n.language}&key=${google_key}`,
        requestOptions,
      );
      const result = await response.json();
      if (result && result.results.length > 0) {
        const address = result.results[0].formatted_address;
        setStartname(address);
        console.log('Location Name:', address);
      }
    } catch (error) {
      console.log('Error fetching location name:', error);
    }
  };

  // Handle selecting current location
  const handleUseCurrentLocation = async () => {
    if (currentLocation) {
      setSelectedLocation(currentLocation);
      await getLocationName(
        currentLocation.latitude,
        currentLocation.longitude,
      );
    } else {
      Alert.alert(
        t('app.locationPicker.locationUnavailableTitle'),
        t('app.locationPicker.locationUnavailableMessage'),
      );
    }
  };

  // Handle the Done button press
  const handleDone = () => {
    if (selectedLocation) {
      if (type === 'pickup') {
        // navigation.pop();
        navigation.navigate('MainDrawer', {
          screen: 'Home',
          params: {
            DesLoc: destinationLocation,
            DesName: destinationDetails,
            PickLoc: selectedLocation,
            PickName: {
              address: startname,
              latitude: selectedLocation.latitude,
              longitude: selectedLocation.longitude,
            },
            type,
          },
        });
      } else {
        // navigation.pop();
        navigation.navigate('MainDrawer', {
          screen: 'Home',
          params: {
            DesLoc: selectedLocation,
            DesName: {
              address: startname,
              latitude: selectedLocation.latitude,
              longitude: selectedLocation.longitude,
            },
            type,
            PickLoc: pickupLocation,
            PickName: pickupDetails,
          },
        });
      }
    } else {
      Alert.alert(
        t('app.locationPicker.noLocationSelectedTitle'),
        t('app.locationPicker.noLocationSelectedMessage'),
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Google Places Autocomplete */}
      {/* <GooglePlacesAutocomplete
        placeholder={t('Search for a place')}
        fetchDetails={true}
        onPress={(data, details = null) => {
          const latitude = details.geometry.location.lat;
          const longitude = details.geometry.location.lng;
          setSelectedLocation({latitude, longitude});
          setStartname(details.formatted_address);
          setInitialRegion({
            ...initialRegion,
            latitude,
            longitude,
          });
        }}
        query={{
          key: google_key,
          language: i18n.language === 'ar' ? 'ar' : 'en',
        }}
        styles={{
          container: {
            flex: 0,
            width: '100%',
            padding: 10,
            position: 'absolute',
            top: 50,
            zIndex: 1,
          },
          listView: {backgroundColor: 'white'},
          textInputContainer: {
            // backgroundColor: 'white',
            borderRadius: 10,
            paddingHorizontal: 15,
          },
          textInput: {
            height: 40,
            fontSize: 16,
            backgroundColor: 'lightgrey',
          },
        }}
      /> */}

      {/* Map view */}
      {initialRegion && initialRegion.latitude && initialRegion.longitude ? (
        <MapView
          style={styles.map}
          initialRegion={initialRegion}
          onPress={handleMapPress}
          showsUserLocation={true}
          showsMyLocationButton={false}
        >
          {selectedLocation && (
            <Marker
              coordinate={selectedLocation}
              title={t('app.locationPicker.selectedLocationMarker')}
            />
          )}
        </MapView>
      ) : (
        <Loading />
      )}

      {/* Use Current Location Button */}
      <TouchableOpacity
        style={styles.currentLocationButton}
        onPress={handleUseCurrentLocation}
      >
        <Icon name="locate" size={28} color="#0077a6" />
      </TouchableOpacity>

      {/* Done Button */}
      {startname && selectedLocation && (
        <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
          <Text style={styles.doneButtonText}>
            {t('app.locationPicker.done')}
          </Text>
        </TouchableOpacity>
      )}

      {/* Location Info */}
      {startname && (
        <View style={styles.locationInfo}>
          <Text style={styles.locationText}>{startname}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  currentLocationButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  doneButton: {
    position: 'absolute',
    bottom: 108,
    textShadowColor: 'blacks',
    left: 20,
    right: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 5,
    width: '30%',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  doneButtonText: {
    color: '#0077a6',
    fontSize: 20,
    fontWeight: '600',
  },
  locationInfo: {
    position: 'absolute',
    bottom: 230,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 10,
    borderRadius: 10,
  },
  locationText: {
    color: '#fff',
    fontSize: 16,
  },
});

export default LocationPicker;
