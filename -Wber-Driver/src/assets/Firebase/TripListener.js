import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';

const useTripStatus = (tripId) => {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!tripId) {return;}

    const ref = database().ref(`/trips/${tripId}/status`);

    const onValueChange = ref.on('value', snapshot => {
      const value = snapshot.val();
      console.log('Trip status updated:', value);
      setStatus(value);
    });

    return () => ref.off('value', onValueChange);
  }, [tripId]);

  return status;
};

export default useTripStatus;
