import { useEffect } from 'react';
import messaging from '@react-native-firebase/messaging';
import { useNavigation } from '@react-navigation/native';
import { Platform, PermissionsAndroid, Vibration } from 'react-native';
import { storeJsonData } from '../Storage/storage';
import Toast from 'react-native-toast-message';
import { useTripModal } from '../../context';
import notifee, { AndroidImportance } from '@notifee/react-native';

const NotificationHandler = () => {
  const navigation = useNavigation();
  const { showTripModal } = useTripModal();

  const getDeviceToken = async () => {
    try {
      const authStatus = await messaging().hasPermission();
      if (authStatus !== messaging.AuthorizationStatus.AUTHORIZED) {
        await messaging().requestPermission();
      }

      const token = await messaging().getToken();
      console.log('FCM Token:', token);

      await storeJsonData('fcm_token', token);

      return token;
    } catch (error) {
      console.log('Error fetching FCM token:', error);
      return null;
    }
  };

  const requestUserPermission = async () => {
    if (Platform.OS === 'ios') {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      console.log('Authorization status:', enabled ? 'Granted' : 'Denied');
    } else {
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
    }
  };

  useEffect(() => {
    requestUserPermission();
    getDeviceToken();

    const unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
      console.log('Received foreground notification:', remoteMessage);
      Vibration.vibrate();

      // Play sound + show notification
      await notifee.displayNotification({
        title: remoteMessage.notification?.title || 'New Notification',
        body: remoteMessage.notification?.body || 'You have a new message',
        android: {
          channelId: 'default',
          sound: 'default', // 🔊 ensure sound plays
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
        },
      });

      // Handle trip request logic
      if (
        remoteMessage?.data?.action === 'accept_trip' &&
        remoteMessage?.data?.type === 'trip_request'
      ) {
        try {
          const tripData = JSON.parse(remoteMessage.data.trip);
          const tripInfo = {
            tripId: tripData.id,
            trip: tripData,
            pickupName: tripData.pickup_name || remoteMessage.data.pickup_name,
            dropoffName:
              tripData.dropoff_name || remoteMessage.data.dropoff_name,
            timestamp: remoteMessage.data.timestamp,
            estimatedFare: tripData.estimated_fare,
            paymentMethod: tripData.payment_method,
            vehicleTypeId: tripData.vehicle_type_id,
            pickupLat: tripData.pickup_lat,
            pickupLng: tripData.pickup_lng,
            dropoffLat: tripData.dropoff_lat,
            dropoffLng: tripData.dropoff_lng,
            distance:tripData.trip_details.distance_text,
            userId: tripData.user_id,
          };
          showTripModal(tripInfo);
        } catch (error) {
          console.error('Error parsing trip data:', error);
        }
      } 
      // else {
      //   Toast.show({
      //     type: 'success',
      //     text1: remoteMessage.notification?.title || 'New Notification',
      //     text2: remoteMessage.notification?.body || 'You have a new message',
      //   });
      // }
    });

    // Handle notifications in background
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('Notification in background 📩 : ', remoteMessage);

      // Check if this is a trip request notification
      if (
        remoteMessage?.data?.action === 'accept_trip' &&
        remoteMessage?.data?.type === 'trip_request'
      ) {
        try {
          const tripData = JSON.parse(remoteMessage.data.trip);
          const tripInfo = {
            tripId: tripData.id,
            trip: tripData,
            pickupName: tripData.pickup_name || remoteMessage.data.pickup_name,
            dropoffName:
              tripData.dropoff_name || remoteMessage.data.dropoff_name,
            timestamp: remoteMessage.data.timestamp,
            estimatedFare: tripData.estimated_fare,
            paymentMethod: tripData.payment_method,
            vehicleTypeId: tripData.vehicle_type_id,
            pickupLat: tripData.pickup_lat,
            pickupLng: tripData.pickup_lng,
            dropoffLat: tripData.dropoff_lat,
            dropoffLng: tripData.dropoff_lng,
            userId: tripData.user_id,
          };
          // Note: Background handler can't directly show modal, but we can store the notification
          // When app comes to foreground, we can check for pending trip notifications
          console.log('Trip request received in background:', tripInfo);
        } catch (error) {
          console.error('Error parsing trip data in background:', error);
        }
      }
    });

    // Handle notification when app is in background or closed
    const unsubscribeOnNotificationOpenedApp =
      messaging().onNotificationOpenedApp(remoteMessage => {
        if (
          remoteMessage?.data?.action === 'accept_trip' &&
          remoteMessage?.data?.type === 'trip_request'
        ) {
          try {
            const tripData = JSON.parse(remoteMessage.data.trip);
            const tripInfo = {
              tripId: tripData.id,
              trip: tripData,
              pickupName:
                tripData.pickup_name || remoteMessage.data.pickup_name,
              dropoffName:
                tripData.dropoff_name || remoteMessage.data.dropoff_name,
              timestamp: remoteMessage.data.timestamp,
              estimatedFare: tripData.estimated_fare,
              paymentMethod: tripData.payment_method,
              vehicleTypeId: tripData.vehicle_type_id,
              pickupLat: tripData.pickup_lat,
              pickupLng: tripData.pickup_lng,
              dropoffLat: tripData.dropoff_lat,
              dropoffLng: tripData.dropoff_lng,
              userId: tripData.user_id,
            };
            showTripModal(tripInfo);
          } catch (error) {
            console.error(
              'Error parsing trip data from notification opened:',
              error,
            );
          }
        } else if (remoteMessage?.data?.screen) {
          const params = JSON.parse(remoteMessage.data.params || '{}');
          navigation.navigate('Notifications', params);
        }
      });

    // Open app from closed state
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (
          remoteMessage?.data?.action === 'accept_trip' &&
          remoteMessage?.data?.type === 'trip_request'
        ) {
          try {
            const tripData = JSON.parse(remoteMessage.data.trip);
            const tripInfo = {
              tripId: tripData.id,
              trip: tripData,
              pickupName:
                tripData.pickup_name || remoteMessage.data.pickup_name,
              dropoffName:
                tripData.dropoff_name || remoteMessage.data.dropoff_name,
              timestamp: remoteMessage.data.timestamp,
              estimatedFare: tripData.estimated_fare,
              paymentMethod: tripData.payment_method,
              vehicleTypeId: tripData.vehicle_type_id,
              pickupLat: tripData.pickup_lat,
              pickupLng: tripData.pickup_lng,
              dropoffLat: tripData.dropoff_lat,
              dropoffLng: tripData.dropoff_lng,
              userId: tripData.user_id,
            };
            showTripModal(tripInfo);
          } catch (error) {
            console.error(
              'Error parsing trip data from initial notification:',
              error,
            );
          }
        } else if (remoteMessage?.data?.screen) {
          const params = JSON.parse(remoteMessage.data.params || '{}');
          navigation.navigate('Notifications', params);
        }
      });

    return () => {
      unsubscribeOnMessage();
      unsubscribeOnNotificationOpenedApp();
    };
  }, [navigation, showTripModal]);

  return null;
};

export default NotificationHandler;
