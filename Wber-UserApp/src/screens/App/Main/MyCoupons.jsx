/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Clipboard,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  CustomText,
  CustomButton,
  MainContainer,
  CustomHeader,
  Loading,
} from '../../../components';
import { useAppTranslation } from '../../../context';
import { colors } from '../../../assets/style/colors';
import { GetUsedCoupons } from '../../../hook/api';

const MyCoupons = ({ navigation }) => {
  const { t } = useAppTranslation();
  const [coupons, setCoupons] = useState([]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCoupons();
  }, []);

  const getCoupons = async () => {
    setLoading(true);
    try {
      const response = await GetUsedCoupons();
      console.log('response :', response);
      setCoupons(response.data);
    } catch (error) {
      console.log('error :', error);
    } finally {
      setLoading(false);
    }
  };

  // const handleCopyCoupon = async coupon => {
  //   await Clipboard.setString(coupon.code);
  // };

  // const handleUseCoupon = coupon => {
  //   console.log('Using coupon:', coupon.id);
  //   setCoupons(
  //     coupons.map(c => (c.id === coupon.id ? { ...c, used: true } : c)),
  //   );
  //   Alert.alert(
  //     t('app.myCoupons.couponApplied'),
  //     t('app.myCoupons.couponAppliedMessage', { title: coupon.title }),
  //   );
  // };

  const CouponCard = ({ coupon }) => (
    <View style={[styles.couponCard, { backgroundColor: colors.secondary }]}>
      <View style={styles.leftSection}>
        <View
          style={[styles.iconContainer, { backgroundColor: colors.primary }]}
        >
          {coupon.type === 'fixed' ? (
            <MaterialCommunityIcons
              name="currency-usd"
              size={24}
              color="#FFFFFF"
            />
          ) : coupon.type === 'percentage' ? (
            <Icon name="percentage" size={24} color="#FFFFFF" />
          ) : (
            <Icon name="currency-usd" size={24} color="#FFFFFF" />
          )}
        </View>

        <View style={styles.detailsSection}>
          <CustomText variant="h3" style={[{ color: colors.primary }]}>
            '{coupon.code}'
          </CustomText>
          <CustomText style={styles.couponDescription}>
            {t('app.myCoupons.value')} : {coupon.value} {t('app.currency')}
          </CustomText>
          <CustomText style={styles.couponValidity}>
            {t('app.myCoupons.minTripAmount')} : {coupon.min_trip_amount}{' '}
            {t('app.currency')}
          </CustomText>
        </View>
      </View>

      <View style={styles.rightSection}>
        <CustomText variant="h3" style={[{ color: colors.primary }]}>
          {coupon.type === 'fixed'
            ? t('app.myCoupons.fixed')
            : coupon.type === 'percentage'
            ? t('app.myCoupons.percentage')
            : t('app.myCoupons.free')}
        </CustomText>
      </View>

      {/* Bottom Action Bar */}
      <View style={styles.actionBar}>
        <CustomButton
          title={t('app.myCoupons.used')}
          // onPress={() => handleUseCoupon(coupon)}
          disabled={true}
          style={styles.useButton}
          textStyle={styles.useButtonText}
        />
      </View>
    </View>
  );

  return (
    <MainContainer backgroundColor="#FFFFFF">
      {loading ? (
        <Loading />
      ) : (
        <View style={styles.container}>
          <CustomHeader
            navigation={navigation}
            title={t('app.myCoupons.title')}
          />

          <View style={styles.countContainer}>
            <CustomText style={styles.countText}>
              {coupons.filter(c => !c.used).length}{' '}
              {t('app.myCoupons.availableCoupons')}
            </CustomText>
          </View>

          {coupons.length > 0 ? (
            <FlatList
              data={coupons}
              keyExtractor={item => item.id.toString()}
              renderItem={({ item }) => <CouponCard coupon={item} />}
              scrollEnabled={true}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            />
          ) : (
            <View style={styles.emptyContainer}>
              <Icon name="ticket-outline" size={60} color="#CCC" />
              <CustomText style={styles.emptyText}>
                {t('app.myCoupons.noCouponsAvailable')}
              </CustomText>
              <CustomText style={styles.emptySubText}>
                {t('app.myCoupons.checkBackLater')}
              </CustomText>
            </View>
          )}
        </View>
      )}
    </MainContainer>
  );
};

export default MyCoupons;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  countContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  countText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  listContent: {
    padding: 12,
    paddingBottom: 24,
  },
  couponCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  detailsSection: {
    flex: 1,
  },
  couponTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 3,
  },
  couponDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  couponValidity: {
    fontSize: 12,
    color: '#999',
  },
  rightSection: {
    position: 'absolute',
    top: 16,
    right: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  discountText: {
    fontSize: 24,
    fontWeight: '700',
  },
  actionBar: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  copyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    gap: 6,
  },
  copyButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  useButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 10,
  },
  useButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 14,
    color: '#CCC',
    marginTop: 8,
    textAlign: 'center',
  },
});
