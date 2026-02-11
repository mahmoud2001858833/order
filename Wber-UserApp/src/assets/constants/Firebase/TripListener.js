import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';

const useTripStatus = (tripId) => {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    console.log('status :::::::::::::::::::::::::::99:',tripId);
    if (!tripId) {return;}

    const ref = database().ref(`/trips/${tripId}/status`);

    const currentDateTime = new Date().toLocaleString();

    console.log("==============useTripStatus===================");
    console.log(`Ref: ${ref.toString()}`);
    console.log(`Timestamp: ${currentDateTime}`);
    console.log("=============useTripStatus====================");

    
    const onValueChange = ref.on('value', snapshot => {
      const value = snapshot.val();
      console.log('Trip status updated:', value);
      setStatus(value);
    });

    return () => ref.off('value', onValueChange);
  }, [tripId]);

  console.log('status :::::::::::::::::::::::::::55:',status);

  return status;
};

export default useTripStatus;
