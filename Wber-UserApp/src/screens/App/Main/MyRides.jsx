/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, Image, ActivityIndicator } from 'react-native';
import { CustomText, MainContainer, CustomHeader } from '../../../components';
import { useAppTranslation } from '../../../context';
import { colors } from '../../../assets/style/colors';
import { GetHistory } from '../../../hook/api';
import Icon from 'react-native-vector-icons/Ionicons';

const MyRides = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [rides, setRides] = useState([]);
  const [page, setPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchRides = async (pageToLoad = 1, isRefresh = false) => {
    try {
      const response = await GetHistory(pageToLoad);
      const items = Array.isArray(response?.data) ? response.data : [];
      if (isRefresh || pageToLoad === 1) {
        console.log('items :', items);
        setRides(items);
      } else {
        setRides(prev => [...prev, ...items]);
      }
      setHasMore(items.length > 0);
      setPage(pageToLoad);
    } catch (error) {
      console.log('error :', error);
    }
  };
  useEffect(() => {
    fetchRides(1);
  }, []);

  const onRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setHasMore(true);
    await fetchRides(1, true);
    setIsRefreshing(false);
  };

  const loadMore = async () => {
    if (isLoadingMore || isRefreshing || !hasMore) return;
    setIsLoadingMore(true);
    await fetchRides(page + 1);
    setIsLoadingMore(false);
  };

  const RideCard = ({ ride }) => (
    <View style={styles.rideCard}>
      <View style={styles.cardHeader}>
        <CustomText style={styles.dateText}>{ride.requested_at}</CustomText>
        {/* <TouchableOpacity
          style={styles.moreButton} 
        >
          <Icon name="ellipsis-vertical" size={20} color="#666" />
        </TouchableOpacity> */}
      </View>

      <View style={styles.driverSection}>
        <Image source={{ uri: ride.driver?.avatar }} style={styles.driverImage} />
        <View style={styles.driverInfo}>
          <CustomText style={styles.driverName}>{ride.driver?.name || t('app.myRides.noDriver')}</CustomText>
        </View>
      </View>

      <View style={styles.tripDetails}>
        <View style={styles.locationRow}>
          <View
            style={[styles.locationDot, { backgroundColor: colors.primary }]}
          >
            <CustomText size={12}>●</CustomText>
          </View>
          <View style={styles.locationInfo}>
            <CustomText style={styles.locationLabel}>
              {t('app.myRides.pickUp')}
            </CustomText>
            <CustomText style={styles.locationAddress} numberOfLines={1}>
              {ride.pickup_name}
            </CustomText>
          </View>
        </View>

        <View style={styles.dividerLine} />

        <View style={styles.locationRow}>
          <View
            style={[styles.locationDot, { backgroundColor: colors.primary }]}
          >
            <CustomText size={12}>●</CustomText>
          </View>
          <View style={styles.locationInfo}>
            <CustomText style={styles.locationLabel}>
              {t('app.myRides.dropOff')}
            </CustomText>
            <CustomText style={styles.locationAddress} numberOfLines={1}>
              {ride.dropoff_name}
            </CustomText>
          </View>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <CustomText style={styles.fareText}>{ride.estimated_fare.toFixed(2)} {t('app.currency')} </CustomText>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                ride.status === 'completed'
                  ? colors.primary + '70'
                  : ride.status === 'cancelled'
                  ? '#FF000070'
                  : ride.status === 'pending'
                  ? '#FFFF0070'
                  : ride.status === 'accepted'
                  ? '#00FF0070'
                  : ride.status === 'in_progress'
                  ? '#0000FF70'
                  : '#000000',
            },
          ]}
        >
          <CustomText
            style={[
              styles.statusText,
              {
                color: '#FFFFFF' ,
              },
            ]}
          >
            {ride.status}
          </CustomText>
        </View>
      </View>
    </View>
  );

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <CustomHeader navigation={navigation} title={t('app.myRides.title')} />

        {!isLoadingMore && rides.length > 0 ? (
        <FlatList
          data={rides}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => <RideCard ride={item} />}
          scrollEnabled={true}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={styles.listContent}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          ListFooterComponent={
            isLoadingMore ? (
              <View style={{ paddingVertical: 12 }}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null
          }
        />
        ) : (
          <View style={styles.emptyContainer}>
            <Icon name="car-sport" size={60} color="#CCC" />
            <CustomText variant="h3" style={styles.emptyText}>{t('app.myRides.noRides')}</CustomText>
          </View>
        )}
      </View>
    </MainContainer>
  );
};

export default MyRides;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  rideCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateText: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500',
  },
  moreButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  driverImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    backgroundColor: '#F0F0F0',
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 3,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  tripDetails: {
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  locationAddress: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500',
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 10,
    marginLeft: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  fareText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer:{
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  emptyText: {
    color: '#000',
    marginTop: 10,
  },
});
