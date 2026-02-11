/* eslint-disable react-native/no-inline-styles */
import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomText } from '../../../components';
import { colors } from '../../../assets/style/colors';
import { useAppTranslation } from '../../../context/useTranslation';
import { useNavigation } from '@react-navigation/native';

const Payment = ({ route }) => {
  const { t } = useAppTranslation();
  const navigation = useNavigation();
  const webViewRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);

  const { checkoutUrl, tripId, paymentMethod } = route.params || {};

  const handleNavigationStateChange = navState => {
    setCanGoBack(navState.canGoBack);
    setLoading(navState.loading);

    const url = navState.url?.toLowerCase() || '';
    
    if (
      url.includes('success') || 
      url.includes('payment-success') || 
      url.includes('completed') ||
      url.includes('checkout/success') ||
      url.includes('payment_complete')
    ) {
      handlePaymentSuccess();
    } else if (
      url.includes('cancel') || 
      url.includes('payment-cancel') || 
      url.includes('failed') ||
      url.includes('checkout/cancel') ||
      url.includes('payment_failed')
    ) {
      handlePaymentCancel();
    }
  };

  const handlePaymentSuccess = () => {
    const autoCancelAt = Date.now() + 60000;
    
    Alert.alert(
      t('payment.success') || '',
      t('payment.successMessage') || '',
      [
        {
          text: t('common.ok') || 'OK',
          onPress: () => {
            navigation.navigate('Searching', {
              tripId,
              paymentMethod,
              autoCancelAt,
            });
          },
        },
      ],
      { cancelable: false },
    );
  };

  const handlePaymentCancel = () => {
    Alert.alert(
      t('payment.cancelled') || '',
      t('payment.cancelMessage') || '',
      [
        {
          text: t('common.ok') || 'OK',
          onPress: () => {
            navigation.goBack();
          },
        },
      ],
    );
  };

  const handleClose = () => {
    Alert.alert(
      t('payment.cancelPayment') || '',
      t('payment.cancelConfirm') || '',
      [
        {
          text: t('common.no') || 'No',
          style: 'cancel',
        },
        {
          text: t('common.yes') || 'Yes',
          style: 'destructive',
          onPress: () => {
            navigation.goBack();
          },
        },
      ],
    );
  };

  if (!checkoutUrl) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <CustomText variant="h3" style={styles.headerTitle}>
            {t('payment.title') || ''}
          </CustomText>
        </View>
        <View style={styles.errorContainer}>
          <CustomText align="center" variant="body">
            {t('payment.error') || ''}
          </CustomText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleClose}
          style={styles.backButton}
        >
          <Icon name="close" size={24} color="#000" />
        </TouchableOpacity>
        <CustomText variant="h3" style={styles.headerTitle}>
          {t('payment.title') || 'Payment'}
        </CustomText>
        <View style={{ width: 40 }} />
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <CustomText style={styles.loadingText} align="center">
            {t('payment.loading') || 'Loading payment...'}
          </CustomText>
        </View>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: checkoutUrl }}
        style={styles.webview}
        onNavigationStateChange={handleNavigationStateChange}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={syntheticEvent => {
          const { nativeEvent } = syntheticEvent;
          console.error('WebView error: ', nativeEvent);
          Alert.alert(
            t('common.error') || 'Error',
            t('payment.loadError') || '',
            [
              {
                text: t('common.ok') || 'OK',
                onPress: () => navigation.goBack(),
              },
            ],
          );
        }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
        mixedContentMode="always"
      />
    </View>
  );
};

export default Payment;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 150,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});

