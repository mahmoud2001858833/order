/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { MainContainer, CustomText, CustomHeader } from '../../../components';
import { useAppTranslation } from '../../../context';
import { colors } from '../../../assets/style/colors';
import { GetNotification, ReadNotification, ReadAllNotification } from '../../../hook/api';

const Notifications = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation();
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async (pageToLoad = 1, isRefresh = false) => {
    try {
      const response = await GetNotification(pageToLoad);
      const items = Array.isArray(response?.data) ? response.data : [];
      const nextHasMore = !!response?.pagination?.has_more;
      const serverUnreadCount = response?.meta?.unread_count;

      if (isRefresh || pageToLoad === 1) {
        setNotifications(items);
      } else {
        setNotifications(prev => [...prev, ...items]);
      }

      setHasMore(nextHasMore);
      setPage(pageToLoad);
      if (typeof serverUnreadCount === 'number') {
        setUnreadCount(serverUnreadCount);
      } else if (isRefresh || pageToLoad === 1) {
        setUnreadCount(items.filter(n => !n.read).length);
      }
    } catch (error) {
      console.log('error :', error);
    }
  }, []);
  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  const handleNotificationPress = async (notification) => {
    console.log('Notification tapped:', notification.id);
    const wasUnread = !notification.read;
    const prevList = notifications;
    setNotifications(prev => prev.map(n => {
      if (n.id === notification.id) {
        return { ...n, read: true };
      }
      return n;
    }));
    if (wasUnread) setUnreadCount(c => Math.max(0, c - 1));

    try {
      await ReadNotification(notification.id);
    } catch (e) {
      // rollback on failure
      setNotifications(prevList);
      if (wasUnread) setUnreadCount(c => c + 1);
    }
  };

  const handleDeleteNotification = (notificationId) => {
    setNotifications(prev => {
      const toDelete = prev.find(n => n.id === notificationId);
      if (toDelete && !toDelete.read) {
        setUnreadCount(c => Math.max(0, c - 1));
      }
      return prev.filter(n => n.id !== notificationId);
    });
  };

  const handleClearAll = async () => {
    const prevList = notifications;
    const prevUnread = unreadCount;
    // optimistic: mark all read locally
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await ReadAllNotification();
    } catch (e) {
      // rollback
      setNotifications(prevList);
      setUnreadCount(prevUnread);
    }
  };

  const onRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setHasMore(true);
    await fetchNotifications(1, true);
    setIsRefreshing(false);
  };

  const loadMore = async () => {
    if (isLoadingMore || isRefreshing || !hasMore) return;
    setIsLoadingMore(true);
    await fetchNotifications(page + 1);
    setIsLoadingMore(false);
  };



  const NotificationCard = ({ notification }) => (
    <TouchableOpacity
      style={[
        styles.notificationCard,
        !notification.read && styles.unreadCard,
      ]}
      onPress={() => handleNotificationPress(notification)}
      activeOpacity={0.7}>
      
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: `${colors.primary}30`},
        ]}>
        <Icon name={'notifications'} size={24} color={colors.primary} />
      </View>

      <View style={styles.contentContainer}>
        <CustomText variant="caption" style={styles.notificationTitle}>
          {isRTL ? notification.title_ar : notification.title_en}
        </CustomText>
        <CustomText
          variant="small"
          style={styles.notificationMessage}
          numberOfLines={2}>
          {isRTL ? notification.body_ar : notification.body_en}
        </CustomText>
        <CustomText variant="small" style={styles.timestamp}>
          {notification.created_at}
        </CustomText>
      </View>

      {!notification.read && (
        <View style={styles.unreadDot} />
      )}

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteNotification(notification.id)}>
        <Icon name="close" size={20} color="#999" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const localUnreadCount = unreadCount;

  return (
    <MainContainer backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <CustomHeader 
          navigation={navigation}
          title={t('app.notifications.title')}
        />
        
        {localUnreadCount > 0 && (
          <View style={styles.badgeHeader}>
            <CustomText variant="caption" style={styles.badgeHeaderText}>
              {localUnreadCount} {t('app.notifications.unreadNotifications')}
            </CustomText>
          </View>
        )}

        {!isLoadingMore && notifications.length > 0 && (
          <TouchableOpacity
            style={styles.clearAllButton}
            onPress={handleClearAll}>
            <CustomText variant="caption" style={styles.clearAllText}>{t('app.notifications.clearAll')}</CustomText>
          </TouchableOpacity>
        )}

        {!isLoadingMore && notifications.length > 0 ? (
          <FlatList
            data={notifications}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => <NotificationCard notification={item} />}
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.listFooter}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              ) : null
            }
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Icon name="notifications-off" size={60} color="#CCC" />
            <CustomText variant="h3" style={styles.emptyText}>
              {t('app.notifications.noNotificationsYet')}
            </CustomText>
            <CustomText variant="caption" style={styles.emptySubText}>
              {t('app.notifications.notificationsWillAppear')}
            </CustomText>
          </View>
        )}
      </View>
    </MainContainer>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  badgeHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  badgeHeaderText: {
    color: colors.primary,
    fontWeight: '600',
  },
  clearAllButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    alignItems: 'flex-end',
  },
  clearAllText: {
    color: colors.primary,
  },
  listContent: {
    padding: 12,
    paddingBottom: 24,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  unreadCard: {
    backgroundColor: '#F9F9F9',
    borderColor: '#E8E8E8',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contentContainer: {
    flex: 1,
  },
  notificationTitle: {
    color: '#000',
    marginBottom: 4,
  },
  notificationMessage: {
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  timestamp: {
    color: '#999',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: 8,
  },
  deleteButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    color: '#999',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubText: {
    color: '#CCC',
    marginTop: 8,
    textAlign: 'center',
  },
  listFooter: {
    paddingVertical: 12,
  },
});