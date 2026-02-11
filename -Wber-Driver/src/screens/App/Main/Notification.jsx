import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, SectionList, TouchableOpacity } from 'react-native';
import {
  MainContainer,
  CustomText,
  CustomHeader,
  CustomLoading,
} from '../../../components';
import { colors } from '../../../assets/style/colors';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import { useAppTranslation } from '../../../context/useTranslation';
import { GetNotifications, ReadNotification } from '../../../hook/api';
import Icon from 'react-native-vector-icons/Ionicons';

const Notification = ({ navigation }) => {
  const { t, currentLanguage } = useAppTranslation();
  const [notificationData, setNotificationData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Transform API data to display format and group by date
  const transformNotificationData = useCallback(
    data => {
      if (!Array.isArray(data)) return [];

      // Transform to notification format
      const transformed = data.map(item => {
        const lang = currentLanguage === 'ar' ? '_ar' : '_en';
        const formattedTime = item.created_at
          ? new Date(item.created_at).toLocaleTimeString(
              currentLanguage === 'ar' ? 'ar-SA' : 'en-US',
              {
                hour: '2-digit',
                minute: '2-digit',
              },
            )
          : '';

        return {
          id: item.id,
          title: item[`title${lang}`] || item.title_en || item.title_ar || '',
          description:
            item[`body${lang}`] || item.body_en || item.body_ar || '',
          time: formattedTime,
          isRead: item.read === 1,
          image: item.image,
          type: item.type || 'notification',
          icon: item.icon || '🔔',
          createdAt: item.created_at,
        };
      });

      // Group by date (Today, Yesterday, or specific date)
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const grouped = transformed.reduce((acc, item) => {
        if (!item.createdAt) return acc;

        const itemDate = new Date(item.createdAt);
        const itemDateOnly = new Date(
          itemDate.getFullYear(),
          itemDate.getMonth(),
          itemDate.getDate(),
        );
        const diffTime = today - itemDateOnly;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        let sectionTitle;
        if (diffDays === 0) {
          sectionTitle = t('notification.today');
        } else if (diffDays === 1) {
          sectionTitle = t('notification.yesterday');
        } else {
          sectionTitle = itemDate.toLocaleDateString(
            currentLanguage === 'ar' ? 'ar-SA' : 'en-US',
            {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            },
          );
        }

        // Find or create section
        let section = acc.find(s => s.title === sectionTitle);
        if (!section) {
          section = { title: sectionTitle, data: [] };
          acc.push(section);
        }

        section.data.push(item);
        return acc;
      }, []);

      return grouped;
    },
    [currentLanguage, t],
  );

  const getNotificationData = useCallback(
    async (page = 1, isRefresh = false) => {
      if (isRefresh) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const response = await GetNotifications(page);
        console.log('response', response);

        const transformedData = transformNotificationData(response.data || []);

        if (isRefresh) {
          setNotificationData(transformedData);
        } else {
          setNotificationData(prevData => [...prevData, ...transformedData]);
        }

        setHasMore(response.pagination?.has_more || false);
      } catch (error) {
        console.log('error', error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [transformNotificationData],
  );

  const loadMoreNotifications = useCallback(() => {
    if (!loadingMore && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      getNotificationData(nextPage, false);
    }
  }, [loadingMore, hasMore, currentPage, getNotificationData]);

  useEffect(() => {
    getNotificationData(1, true);
  }, [getNotificationData]);

  const getIconBackgroundColor = type => {
    switch (type) {
      case 'payment':
        return '#4CAF50';
      case 'discount':
        return '#FF9800';
      case 'card':
        return '#2196F3';
      case 'wallet':
        return '#9C27B0';
      default:
        return colors.primary;
    }
  };

  const handleNotificationPress = async item => {
    console.log('item', item);
    setNotificationData(prev => 
      prev.map(section => ({
        ...section,
        data: section.data.map(n => 
          n.id === item.id ? { ...n, isRead: true } : n
        )
      }))
    );
    
    try {
      const response = await ReadNotification(item.id);
      console.log('response', response);
    } catch (error) {
      console.log('error', error);
      setNotificationData(prev => 
        prev.map(section => ({
          ...section,
          data: section.data.map(n => 
            n.id === item.id ? { ...n, isRead: false } : n
          )
        }))
      );
    }
  };

  const onRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setHasMore(true);
    await getNotificationData(1, true);
    setIsRefreshing(false);
  };

  const renderNotificationItem = ({ item }) => (
    <TouchableOpacity
      style={styles.notificationCard}
      activeOpacity={0.7}
      onPress={() => handleNotificationPress(item)}
    >
      <View style={styles.cardContent}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: getIconBackgroundColor(item.type) },
          ]}
        >
          <CustomText style={styles.notificationIcon}>{item.icon}</CustomText>
        </View>
        <View style={styles.notificationContent}>
          <View style={styles.titleRow}>
            <CustomText
              style={[
                styles.notificationTitle,
                !item.isRead && styles.unreadTitle,
              ]}
            >
              {item.title}
            </CustomText>
            {!item.isRead && <View style={styles.unreadDot} />}
          </View>
          <CustomText style={styles.notificationDescription}>
            {item.description}
          </CustomText>
          <CustomText style={styles.notificationTime}>{item.time}</CustomText>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderSectionHeader = ({ section: { title } }) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderContent}>
        <CustomText style={styles.sectionTitle}>{title}</CustomText>
        <View style={styles.sectionLine} />
      </View>
    </View>
  );

  return (
    <MainContainer backgroundColor="#fff">
      <View style={styles.container}>
        <CustomHeader title={t('notification.title')} showBackButton={false} />
        <View style={styles.listContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <CustomLoading />
            </View>
          ) : notificationData.length > 0 ? (
            <SectionList
              sections={notificationData}
              renderItem={renderNotificationItem}
              renderSectionHeader={renderSectionHeader}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              stickySectionHeadersEnabled={false}
              ItemSeparatorComponent={ItemSeparator}
              onEndReached={loadMoreNotifications}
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
              <Icon name="notifications-off" size={60} color={colors.primary} />
              <CustomText variant="h3" align="center" color={colors.primary}>
                {t('notification.empty')}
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
  listContainer: {
    flex: 1,
    paddingHorizontal: scale(16),
  },
  listContent: {
    paddingBottom: scale(20),
  },
  sectionHeader: {
    paddingVertical: scale(20),
    paddingHorizontal: scale(4),
  },
  sectionHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.bold,
    marginRight: scale(12),
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  itemSeparator: {
    height: scale(12),
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    marginHorizontal: scale(4),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cardContent: {
    flexDirection: 'row',
    padding: scale(16),
  },
  iconContainer: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationIcon: {
    fontSize: fontScale(22),
    color: '#FFFFFF',
  },
  notificationContent: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(6),
  },
  notificationTitle: {
    fontSize: fontScale(15),
    fontFamily: 'BalooBhai2-SemiBold',
    color: colors.bold,
    flex: 1,
  },
  unreadTitle: {
    fontFamily: 'BalooBhai2-Bold',
  },
  unreadDot: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: colors.primary,
    marginLeft: scale(8),
  },
  notificationDescription: {
    fontSize: fontScale(13),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.gray,
    lineHeight: scale(18),
    marginBottom: scale(6),
  },
  notificationTime: {
    fontSize: fontScale(11),
    fontFamily: 'BalooBhai2-Regular',
    color: '#9E9E9E',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingMoreContainer: {
    paddingVertical: scale(20),
    alignItems: 'center',
  },
});

const ItemSeparator = () => <View style={styles.itemSeparator} />;

export default Notification;
