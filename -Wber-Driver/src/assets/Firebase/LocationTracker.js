import { useEffect, useRef, useState, useCallback } from 'react';
import { Alert, Platform, PermissionsAndroid, AppState } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import database from '@react-native-firebase/database';
import GeohashService from './Service/GeohashService';

const LocationTracker = ({ driverId }) => {
  const watchId = useRef(null);
  const intervalId = useRef(null);
  const [hasPermission, setHasPermission] = useState(false);
  const isMounted = useRef(true);

  const geohashService = useRef(new GeohashService()).current;

  const requestPermission = useCallback(async () => {
    try {
      if (Platform.OS === 'android') {
        const permissionGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );

        if (permissionGranted) {
          console.log('Location permission already granted');
          setHasPermission(true);
          return true;
        }

        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'This app needs access to your location to track your position while driving',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );

        console.log('Permission request result:', granted);

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          setHasPermission(true);
          return true;
        } else {
          Alert.alert(
            'Permission Required',
            'Location permission is required for this app to work properly. Please enable it in settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Settings',
                onPress: () => {
                  console.log('Open app settings');
                },
              },
            ],
          );
          return false;
        }
      } else {
        const authStatus = await Geolocation.requestAuthorization('whenInUse');
        console.log('iOS location auth status:', authStatus);

        if (authStatus === 'granted' || authStatus === 'whenInUse') {
          setHasPermission(true);
          return true;
        } else {
          Alert.alert('Permission denied', 'Location permission is required!');
          return false;
        }
      }
    } catch (error) {
      console.log('Permission error:', error);
      Alert.alert('Error', 'Failed to request location permission');
      return false;
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  const updateLocationToFirebase = useCallback(
    position => {
      if (!isMounted.current || !driverId) return;

      const { latitude, longitude } = position.coords;

      const geohash = geohashService.encode(latitude, longitude, 8);

      database()
        .ref(`/drivers/${driverId}`)
        .update({
          lat: latitude,
          long: longitude,
          timestamp: Date.now(),
          accuracy: position.coords.accuracy,
          geohash,
        })
        .then(() => console.log('Location updated in Firebase'))
        .catch(err => console.error('Firebase update error:', err));
    },
    [driverId, geohashService],
  );

  const startIntervalFallback = useCallback(() => {
    if (intervalId.current !== null) {
      clearInterval(intervalId.current);
      intervalId.current = null;
    }

    intervalId.current = setInterval(() => {
      if (!isMounted.current) return;

      console.log('Interval-based location update');

      Geolocation.getCurrentPosition(
        position => {
          console.log(
            'Interval getCurrentPosition (high accuracy) success:',
            position,
          );
          updateLocationToFirebase(position);
        },
        error => {
          console.log(
            'High accuracy failed, trying low accuracy:',
            error.message,
          );

          Geolocation.getCurrentPosition(
            position => {
              console.log(
                'Interval getCurrentPosition (low accuracy) success:',
                position,
              );
              updateLocationToFirebase(position);
            },
            error2 => {
              console.log(
                'Low accuracy also failed, trying cached location:',
                error2.message,
              );

              Geolocation.getCurrentPosition(
                position => {
                  console.log(
                    'Interval getCurrentPosition (cached) success:',
                    position,
                  );
                  updateLocationToFirebase(position);
                },
                error3 => {
                  console.error(
                    'All location attempts failed:',
                    error3.message,
                  );
                },
                {
                  enableHighAccuracy: false,
                  timeout: 30000,
                  maximumAge: 60000,
                },
              );
            },
            {
              enableHighAccuracy: false,
              timeout: 20000,
              maximumAge: 30000,
            },
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 10000,
        },
      );
    }, 10000);
  }, [updateLocationToFirebase]);

  const startLocationTracking = useCallback(async () => {
    if (!driverId || !hasPermission) {
      console.log('Cannot start tracking - missing driverId or permission');
      return;
    }

    console.log('Starting location tracking for driver:', driverId);

    if (watchId.current !== null) {
      console.log('Clearing existing watcher:', watchId.current);
      Geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    if (intervalId.current !== null) {
      console.log('Clearing existing interval:', intervalId.current);
      clearInterval(intervalId.current);
      intervalId.current = null;
    }

    Geolocation.getCurrentPosition(
      position => {
        // console.log('getCurrentPosition (high accuracy) success:', position);

        updateLocationToFirebase(position);

        watchId.current = Geolocation.watchPosition(
          pos => {
            if (!isMounted.current) return;

            // console.log('watchPosition success:', {
            //   latitude: pos.coords.latitude,
            //   longitude: pos.coords.longitude,
            //   accuracy: pos.coords.accuracy,
            //   timestamp: pos.timestamp,
            // });

            updateLocationToFirebase(pos);
          },
          error => {
            console.error('watchPosition error:', {
              code: error.code,
              message: error.message,
              PERMISSION_DENIED: error.PERMISSION_DENIED,
              POSITION_UNAVAILABLE: error.POSITION_UNAVAILABLE,
              TIMEOUT: error.TIMEOUT,
            });

            switch (error.code) {
              case error.PERMISSION_DENIED:
                Alert.alert(
                  'Permission Error',
                  'Location permission was denied. Please enable it in settings.',
                );
                break;
              case error.POSITION_UNAVAILABLE:
                Alert.alert(
                  'Location Error',
                  'Location information is unavailable. Please check your GPS settings.',
                );
                break;
              case error.TIMEOUT:
                console.log('Location timeout - retrying with lower accuracy');
                break;
              default:
                console.log('Unknown location error');
            }
          },
          {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 5000,
            distanceFilter: 0,
            showLocationDialog: true,
            forceRequestLocation: true,
          },
        );

        console.log('watchPosition started with ID:', watchId.current);

        startIntervalFallback();
      },
      error => {
        console.log(
          'Initial high accuracy failed, trying low accuracy:',
          error.message,
        );

        Geolocation.getCurrentPosition(
          position => {
            // console.log('getCurrentPosition (low accuracy) success:', position);

            updateLocationToFirebase(position);

            watchId.current = Geolocation.watchPosition(
              pos => {
                if (!isMounted.current) return;

                // console.log('watchPosition success:', {
                //   latitude: pos.coords.latitude,
                //   longitude: pos.coords.longitude,
                //   accuracy: pos.coords.accuracy,
                //   timestamp: pos.timestamp,
                // });

                updateLocationToFirebase(pos);
              },
              error => {
                console.error('watchPosition error:', {
                  code: error.code,
                  message: error.message,
                  PERMISSION_DENIED: error.PERMISSION_DENIED,
                  POSITION_UNAVAILABLE: error.POSITION_UNAVAILABLE,
                  TIMEOUT: error.TIMEOUT,
                });

                switch (error.code) {
                  case error.PERMISSION_DENIED:
                    Alert.alert(
                      'Permission Error',
                      'Location permission was denied. Please enable it in settings.',
                    );
                    break;
                  case error.POSITION_UNAVAILABLE:
                    Alert.alert(
                      'Location Error',
                      'Location information is unavailable. Please check your GPS settings.',
                    );
                    break;
                  case error.TIMEOUT:
                    console.log(
                      'Location timeout - retrying with lower accuracy',
                    );
                    break;
                  default:
                    console.log('Unknown location error');
                }
              },
              {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 10000,
                distanceFilter: 0,
                showLocationDialog: true,
                forceRequestLocation: true,
              },
            );

            // console.log('watchPosition started with ID:', watchId.current);

            startIntervalFallback();
          },
          error2 => {
            console.error(
              'Initial location failed completely:',
              error2.message,
            );
            Alert.alert(
              'Location Error',
              'Unable to get your current location. Please check your GPS settings and try again.',
            );
          },
          {
            enableHighAccuracy: false,
            timeout: 20000,
            maximumAge: 30000,
          },
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 10000,
      },
    );
  }, [
    driverId,
    hasPermission,
    updateLocationToFirebase,
    startIntervalFallback,
  ]);

  useEffect(() => {
    const handleAppStateChange = nextAppState => {
      console.log('App state changed to:', nextAppState);
      if (nextAppState === 'active' && hasPermission && driverId) {
        setTimeout(() => startLocationTracking(), 1000);
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        console.log('App in background - continuing location tracking');
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );
    return () => subscription?.remove();
  }, [startLocationTracking, hasPermission, driverId]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!driverId) {
        console.log('No driverId provided');
        return;
      }

      console.log('Initializing location tracker for driver:', driverId);

      const granted = await requestPermission();
      if (!granted || !mounted) {
        console.log('Permission not granted or component unmounted');
        return;
      }

      setTimeout(() => {
        if (mounted) {
          startLocationTracking();
        }
      }, 1000);
    };

    init();

    return () => {
      mounted = false;
      if (watchId.current !== null) {
        console.log('Cleaning up location watcher:', watchId.current);
        Geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      if (intervalId.current !== null) {
        console.log('Cleaning up interval:', intervalId.current);
        clearInterval(intervalId.current);
        intervalId.current = null;
      }
    };
  }, [driverId, requestPermission, startLocationTracking]);

  return null;
};

export default LocationTracker;
