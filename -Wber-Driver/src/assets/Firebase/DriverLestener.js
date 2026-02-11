import {useEffect, useState} from 'react';
import database from '@react-native-firebase/database';

const useDriverStatus = driverId => {
  const [status, setStatus] = useState({
    latitude: null, 
    longitude: null,
    accuracy: null,
    timestamp: null,
    geohash: null,
    created_at: null,
    updated_at: null,
  });
  // console.log('status ::', status);

  useEffect(() => {
    if (!driverId) {
      return;
    }

    const ref = database().ref(`/drivers/${driverId}`);

    const onValueChange = ref.on('value', snapshot => {
      const value = snapshot.val();
      // console.log('Driver status updated:', value);
      
      if (value) {
        const newStatus = {
          latitude: value.lat || value.latitude || null,
          longitude: value.long || value.longitude || null,
          accuracy: value.accuracy || null,
          timestamp: value.timestamp || null,
          geohash: value.geohash || null,
          created_at: value.created_at || null,
          updated_at: value.updated_at || null,
        };
        // console.log('Setting driver status:', newStatus);
        setStatus(newStatus);
      } else {
        console.log('No driver data found, setting status to null');
        setStatus({latitude: null, longitude: null});
      }
    });

    return () => ref.off('value', onValueChange);
  }, [driverId]);

  return status;
};

export default useDriverStatus;
