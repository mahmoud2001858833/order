import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';

const useTicketsRepliesListener = (ticketId) => {
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ticketId) {
      setLoading(false);
      return;
    }

    const ref = database().ref(`/tickets/${ticketId}/replies`);

    const onValueChange = ref.on('value', snapshot => {
      const value = snapshot.val();
      console.log('Ticket replies updated:', value);

      if (value) {
        const repliesArray = Object.keys(value).map(key => ({
          id: key,
          ...value[key],
        })).sort((a, b) => {
          const timestampA = a.timestamp || a.created_at || 0;
          const timestampB = b.timestamp || b.created_at || 0;
          return timestampA - timestampB;
        });

        setReplies(repliesArray);
      } else {
        setReplies([]);
      }
      setLoading(false);
    });

    return () => ref.off('value', onValueChange);
  }, [ticketId]);

  return { replies, loading };
};

export default useTicketsRepliesListener;
