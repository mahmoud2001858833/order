import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { MainContainer, CustomText, CustomHeader, CustomLoading } from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';
import { GetHistory } from '../../../hook/api';

const History = ({ navigation }) => {
  const { t, currentLanguage } = useAppTranslation();
  const [activeTab, setActiveTab] = useState('completed');
  const [historyData, setHistoryData] = useState({
    completed: [],
    cancelled: [],
  });
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState({
    completed: 1,
    cancelled: 1,
  });
  const [hasMore, setHasMore] = useState({
    completed: true,
    cancelled: true,
  });

  const transformHistoryData = useCallback((data) => {
    if (!Array.isArray(data)) return [];

    return data.map(item => {
      const dateValue = item.accepted_at || item.created_at || item.date;
      const formattedDate = dateValue
        ? new Date(dateValue).toLocaleDateString(
            currentLanguage === 'ar' ? 'ar-SA' : 'en-US',
            {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }
          )
        : '';
      
      const formattedTime = dateValue
        ? new Date(dateValue).toLocaleTimeString(
            currentLanguage ===  'ar-JO',
            {
              hour: '2-digit',
              minute: '2-digit',
            }
          )
        : '';

      return {
        id: item.id?.toString() || Math.random().toString(),
        name: item.user?.name || 'N/A',
        // vehicle: item.vehicle?.model || item.vehicle_model || item.vehicle || 'N/A',
        status: item.status === 'completed' ? 'completed' : 'cancelled',
        date: formattedDate,
        time: formattedTime,
        fare: item.final_fare ? `${parseFloat(item.final_fare).toFixed(2)} ${t('common.currency')}` : '0.00'+t('common.currency'),
        // rating: item.rating || item.rating_star || null,
        reason: item.cancelled_by || null,
      };
    });
  }, [currentLanguage, t]);

  const getHistoryData = useCallback(async (page = 1, tabStatus = 'completed', isRefresh = false) => {
    if (isRefresh) {
      setLoading(true);
      setIsRefreshing(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const apiStatus = tabStatus === 'completed' ? 'completed' : 'cancelled';
      const response = await GetHistory(page, apiStatus);
      console.log('GetHistory response:', response);

      const transformedData = transformHistoryData(response.data || []);

      setHistoryData(prev => ({
        ...prev,
        [tabStatus]: isRefresh ? transformedData : [...prev[tabStatus], ...transformedData],
      }));

      setHasMore(prev => ({
        ...prev,
        [tabStatus]: response.pagination?.has_more || false,
      }));
    } catch (error) {
      console.log('GetHistory error:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setIsRefreshing(false);
    }
  }, [transformHistoryData]);

  const loadMoreData = useCallback(() => {
    const tabStatus = activeTab;
    const currentPageForTab = currentPage[tabStatus];
    const hasMoreForTab = hasMore[tabStatus];

    if (!loadingMore && hasMoreForTab) {
      const nextPage = currentPageForTab + 1;
      setCurrentPage(prev => ({
        ...prev,
        [tabStatus]: nextPage,
      }));
      getHistoryData(nextPage, tabStatus, false);
    }
  }, [loadingMore, hasMore, currentPage, activeTab, getHistoryData]);

  const onRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setCurrentPage(prev => ({
      ...prev,
      [activeTab]: 1,
    }));
    await getHistoryData(1, activeTab, true);
  }, [activeTab, isRefreshing, getHistoryData]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    // Fetch data if tab is empty
    if (historyData[tab].length === 0) {
      setCurrentPage(prev => ({
        ...prev,
        [tab]: 1,
      }));
      getHistoryData(1, tab, true);
    }
  }, [historyData, getHistoryData]);

  useEffect(() => {
    getHistoryData(1, 'completed', true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


  const getStatusColor = (status) => {
    return status === 'completed' ? '#4CAF50' : '#F44336';
  };


  const renderHistoryItem = ({ item }) => (
    console.log('item ::', item),
    <TouchableOpacity style={styles.historyCard} activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        <View style={styles.customerInfo}>
          <View style={[styles.avatar, { backgroundColor: getStatusColor(item.status) }]}>
            <CustomText style={styles.avatarText}>{item.name.charAt(0)}</CustomText>
          </View>
          <View style={styles.customerDetails}>
            <CustomText style={styles.tripName}>{item.name}</CustomText>
            <CustomText style={styles.tripVehicle}>{item.vehicle}</CustomText>
          </View>
        </View>
        <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(item.status) }]} />
      </View>
      
      <View style={styles.cardBody}>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <CustomText style={styles.infoLabel}>{t('history.date')}</CustomText>
            <CustomText style={styles.infoValue}>{item.date}</CustomText>
          </View>
          <View style={styles.infoItem}>
            <CustomText style={styles.infoLabel}>{t('history.time')}</CustomText>
            <CustomText style={styles.infoValue}>{item.time}</CustomText>
          </View>
        </View>
        
        <View style={styles.fareSection}>
          
          {item.status === 'completed' && item.rating && (
          <View style={styles.fareContainer}>
            <CustomText style={styles.fareLabel}>{t('history.fare')}</CustomText>
            <CustomText style={[styles.fareAmount, { color: getStatusColor(item.status) }]}>
              {item.fare}
            </CustomText>
          </View>
          )}
          
          {item.status === 'cancelled' && item.reason && (
            <View style={styles.reasonContainer}>
              <CustomText style={styles.reasonLabel}>{t('history.cancelled_by')}</CustomText>
              <CustomText style={styles.reasonText}>{item.reason}</CustomText>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        {/* Header */}
        <CustomHeader
          title={t('history.title')}
          showBackButton={false}
        />

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'completed' && styles.activeTab
            ]}
            onPress={() => handleTabChange('completed')}
          >
            <CustomText
              style={[
                styles.tabText,
                activeTab === 'completed' && styles.activeTabText
              ]}
            >
              {t('history.completed')}
            </CustomText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'cancelled' && styles.activeTab
            ]}
            onPress={() => handleTabChange('cancelled')}
          >
            <CustomText
              style={[
                styles.tabText,
                activeTab === 'cancelled' && styles.activeTabText
              ]}
            >
              {t('history.cancelled')}
            </CustomText>
          </TouchableOpacity>
        </View>

        {/* History List */}
        <View style={styles.listContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <CustomLoading />
            </View>
          ) : historyData[activeTab].length > 0 ? (
            <FlatList
              data={historyData[activeTab]}
              renderItem={renderHistoryItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ItemSeparatorComponent={ItemSeparator}
              onEndReached={loadMoreData}
              onEndReachedThreshold={0.5}
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              ListFooterComponent={
                loadingMore ? (
                  <View style={styles.loadingMoreContainer}>
                    <CustomLoading />
                  </View>
                ) : null
              }
            />
          ) : (
            <View style={styles.emptyContainer}>
              <CustomText variant="h3" align="center" color={colors.gray}>
                {t('history.empty')}
              </CustomText>
            </View>
          )}
        </View>
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: scale(70),
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: scale(16),
    marginBottom: scale(20),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(25),
    padding: scale(4),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: scale(12),
    paddingHorizontal: scale(20),
    borderRadius: scale(20),
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.gray,
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: scale(16),
  },
  listContent: {
    paddingBottom: scale(20),
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    marginHorizontal: scale(4),
    marginBottom: scale(16),
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    paddingVertical: scale(16),
    backgroundColor: '#FAFAFA',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
  },
  avatarText: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
    color: '#FFFFFF',
  },
  customerDetails: {
    flex: 1,
  },
  tripName: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.bold,
    marginBottom: scale(2),
  },
  tripVehicle: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
  },
  statusIndicator: {
    width: scale(12),
    height: scale(12),
    borderRadius: scale(6),
  },
  cardBody: {
    padding: scale(20),
  },
  infoGrid: {
    flexDirection: 'row',
    marginBottom: scale(16),
  },
  infoItem: {
    flex: 1,
    paddingRight: scale(10),
  },
  infoLabel: {
    fontSize: fontScale(11),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#9E9E9E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: scale(4),
  },
  infoValue: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.bold,
  },
  fareSection: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: scale(16),
  },
  fareContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(12),
  },
  fareLabel: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.bold,
  },
  fareAmount: {
    fontSize: fontScale(18),
    fontFamily: 'BalooBhai2-Bold',
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingLabel: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.bold,
  },
  ratingDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingStars: {
    fontSize: fontScale(16),
    color: '#FFD700',
    marginRight: scale(8),
  },
  ratingNumber: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.gray,
  },
  reasonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reasonLabel: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.bold,
    flex: 1,
  },
  reasonText: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: '#F44336',
    fontStyle: 'italic',
    flex: 2,
    textAlign: 'right',
  },
  itemSeparator: {
    height: scale(4),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingMoreContainer: {
    paddingVertical: scale(20),
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scale(40),
  },
});

const ItemSeparator = () => <View style={styles.itemSeparator} />;

export default History;

