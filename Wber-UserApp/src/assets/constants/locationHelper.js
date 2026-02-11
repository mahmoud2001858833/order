/* eslint-disable react-hooks/rules-of-hooks */
import {useEffect, useState} from 'react';
import {Alert, PermissionsAndroid, Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import {google_key} from '../../hook/host';

const locationHelper = () => {
  const [location, setLocation] = useState(null);
  const [startname, setStartname] = useState('');
  const [startname2, setStartname2] = useState('');
  const [lastLocationUpdate, setLastLocationUpdate] = useState(null);

  useEffect(() => {
    requestLocationPermission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'This app needs access to your location to find nearby mosques.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Deny',
            buttonPositive: 'Allow',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          getCurrentLocation();
        } else {
          Alert.alert('Permission Denied', 'Cannot access location.');
        }
      } else {
        getCurrentLocation(); // iOS handles permissions separately
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        try {
          if (position && position.coords) {
            const { latitude, longitude } = position.coords;

            // Validate coordinates
            if (typeof latitude === 'number' && typeof longitude === 'number' &&
                !isNaN(latitude) && !isNaN(longitude) &&
                latitude >= -90 && latitude <= 90 &&
                longitude >= -180 && longitude <= 180) {
              
              // Check if location has significantly changed to prevent unnecessary updates
              const newLocation = { latitude, longitude };
              const locationKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
              
              if (lastLocationUpdate !== locationKey) {
                setLastLocationUpdate(locationKey);
                setLocation({
                  latitude,
                  longitude,
                  latitudeDelta: 0.0028,
                  longitudeDelta: 0.0028,
                });
              }
            } else {
              console.warn('Invalid coordinates received:', { latitude, longitude });
              Alert.alert('Location Error', 'Invalid location coordinates received.');
            }
          } else {
            console.warn('Invalid position object:', position);
            Alert.alert('Location Error', 'Invalid location data received.');
          }
        } catch (error) {
          console.warn('Error processing location:', error);
          Alert.alert('Location Error', 'Failed to process location data.');
        }
      },
      error => {
        console.warn('Geolocation error:', error);
        Alert.alert(
          'Location Error',
          'Failed to get location. Ensure GPS is enabled and location permissions are granted.',
        );
      },
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000},
    );
  };

  useEffect(() => {
    if (location && location.latitude && location.longitude && google_key) {
      // Add a small delay to prevent rapid successive calls
      const timeoutId = setTimeout(() => {
        getLocationName(location.latitude, location.longitude);
        getLocationName2(location.latitude, location.longitude);
      }, 500);
      
      return () => clearTimeout(timeoutId);
    }
  }, [location]); // Only call this when the location is updated

  const getLocationName = async (latitude, longitude) => {
    try {
      // Validate input parameters
      if (!latitude || !longitude || !google_key) {
        console.log('Invalid parameters for getLocationName');
        return;
      }

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${google_key}`
      );

      if (!response.ok) {
        console.log('API request failed:', response.status);
        return;
      }

      const result = await response.json();

      // Validate API response structure
      if (!result || result.status !== 'OK' || !result.results || !Array.isArray(result.results) || result.results.length === 0) {
        console.log('Invalid API response:', result);
        return;
      }

      const addressComponents = result.results[0].address_components;

      // Validate address components
      if (!addressComponents || !Array.isArray(addressComponents)) {
        console.log('Invalid address components');
        return;
      }

      // Find city (locality or administrative_area_level_2)
      const cityObj = addressComponents.find(component =>
        component && component.types && Array.isArray(component.types) &&
        (component.types.includes('locality') || component.types.includes('administrative_area_level_2'))
      );

      // Find country
      const countryObj = addressComponents.find(component =>
        component && component.types && Array.isArray(component.types) &&
        component.types.includes('country')
      );

      const city = cityObj && cityObj.long_name ? cityObj.long_name : '';
      const country = countryObj && countryObj.long_name ? countryObj.long_name : '';

      setStartname(`${city}, ${country}`);

      // console.log('City:', city);
      // console.log('Country:', country);
    } catch (error) {
      console.log('Error fetching location name:', error);
    }
  };

  const getLocationName2 = async (latitude, longitude) => {
    try {
      // Validate input parameters
      if (!latitude || !longitude || !google_key) {
        console.log('Invalid parameters for getLocationName2');
        return;
      }

      const requestOptions = {
        method: 'GET',
        redirect: 'follow',
      };

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${google_key}`,
        requestOptions,
      );

      if (!response.ok) {
        // console.log('API request failed:', response.status);
        return;
      }

      const result = await response.json();

      // Validate API response structure
      if (!result || result.status !== 'OK' || !result.results || !Array.isArray(result.results) || result.results.length === 0) {
        // console.log('Invalid API response:', result);
        return;
      }

      const address = result.results[0].formatted_address;

      // Validate address
      if (address && typeof address === 'string') {
        setStartname2(address);
        // console.log('Location Name:', address);
      } else {
        console.log('Invalid address format');
      }
    } catch (error) {
      console.log('Error fetching location name:', error);
    }
  };

//   console.log('FFFFFFFFFFFFFFFFFFFFFFF',startname);

  return {startname,startname2, location};
};

export default locationHelper;
