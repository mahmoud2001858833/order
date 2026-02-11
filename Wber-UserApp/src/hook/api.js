import {
  getStoreJsonData,
  removeStoreData,
  storeJsonData,
} from '../assets/Storage/storage';
import { google_key, host } from './host';
import axios from 'axios';
import { Platform } from 'react-native';

const apiClient = axios.create({
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const externalApiClient = axios.create({
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const handleApiError = error => {
  console.log('error in handle api error', error?.response?.data?.message);

  if (error.code === 'ECONNABORTED') {
    return 'Request timeout. Please check your internet connection and try again.';
  }

  if (error.message === 'Network Error') {
    return 'Network error. Please check your internet connection.';
  }

  return error?.response?.data?.message || error?.response?.data?.errors;
};

const getToken = async () => {
  const token = await getStoreJsonData('auth_token');
  if (!token) {
    throw new Error('Token not found');
  }
  console.log('Retrieved token:', token);
  return token;
};

const saveToken = async token => {
  if (token) {
    await removeStoreData('auth_token');
    await storeJsonData('auth_token', token);
  }
};

const getFCMToken = async () => {
  const token = await getStoreJsonData('fcm_token');
  if (!token) {
    throw new Error('FCMToken not found');
  }
  return token;
};

const getDeviceType = async () => {
  const type = Platform.OS;
  if (!type) {
    throw new Error('DeviceType not found');
  }
  return type;
};

//Auth

export const Loginuser = async (phone, password) => {
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  try {
    const response = await apiClient.post(`${host}user/login`, {
      phone,
      password,
      token: fcmToken,
      platform: deviceType,
    });
    const token = response.data.token;
    await saveToken(token);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response);
    throw error?.response?.data?.errors;
  }
};

export const Signup = async (
  name,
  phone,
  password,
  password_confirmation,
  country_id = 1,
) => {
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  try {
    const response = await apiClient.post(`${host}user/register`, {
      name,
      phone,
      password,
      password_confirmation,
      country_id: country_id || 1,
      token: fcmToken,
      platform: deviceType,
    });
    const token = response.data.token;
    await saveToken(token);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw error?.response?.data;
  }
};

export const verifyOTP = async (phone, otp) => {
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  try {
    const response = await apiClient.post(`${host}user/verify-otp`, {
      phone,
      otp,
      token: fcmToken,
      platform: deviceType,
    });
    const token2 = response.data?.token;
    await saveToken(token2);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const ResendOTP = async phone => {
  try {
    const response = await apiClient.post(`${host}user/resend-otp`, {
      phone,
    });
    const token2 = response.data;
    return token2;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const ForgetPassword = async phone => {
  try {
    const response = await apiClient.post(`${host}user/forget-password`, {
      phone,
    });
    const token2 = response.data;
    return token2;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const ResetPassword = async (
  phone,
  password,
  password_confirmation,
  // otp,
) => {
  try {
    const response = await apiClient.post(`${host}user/reset-password`, {
      phone,
      password,
      password_confirmation,
      // otp,
    });
    const token2 = response.data;
    return token2;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const logout = async () => {
  const token = await getToken();
  const fcmToken = await getFCMToken();
  try {
    const response = await apiClient.post(
      `${host}user/logout`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ' X-Device-Token': fcmToken,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const DeleteAccount = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.delete(`${host}user/delete`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const Countries = async () => {
  try {
    const response = await apiClient.get(`${host}countries`);
    return response.data.countries;
  } catch (error) {
    throw handleApiError(error);
  }
};

//user

export const GetUser = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}user`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const token2 = response.data;
    return token2;
  } catch (error) {
    console.log('error in GetUser',error?.response);
    throw handleApiError(error);
  }
};

export const updateUser = async (name, phone, avatar) => {
  const token = await getToken();
  let formData = new FormData();

  formData.append('name', name);
  formData.append('phone', phone);

  if (avatar) {
    formData.append('avatar', {
      uri: avatar.uri ?? avatar,
      name: avatar.fileName ?? avatar.name ?? 'photo.jpg',
      type: avatar.type ?? 'image/jpeg',
    });
  }

  try {
    const response = await apiClient.post(`${host}user/update`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.user;
  } catch (error) {
    console.log('error in updateUser',error?.response);
    throw handleApiError(error);
  }
};

export const updatePassword = async (
  current_password,
  password,
  password_confirmation,
) => {
  const token = await getToken();
  let formData = {};

  formData.current_password = current_password;
  formData.password = password;
  formData.password_confirmation = password_confirmation;
  try {
    const response = await apiClient.put(`${host}user/password`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//history

export const GetHistory = async (page, status) => {
  const token = await getToken();
  try {
    const response = await apiClient.get(
      `${host}shared/trip-history?page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//notification

export const GetNotification = async page => {
  const token = await getToken();
  try {
    const response = await apiClient.get(
      `${host}get-all-notification/page/${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const ReadNotification = async id => {
  const token = await getToken();
  try {
    const response = await apiClient.patch(
      `${host}notifications/${id}/read`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const ReadAllNotification = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.patch(
      `${host}notifications/read-all`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//trip
export const updateCurrentLocation = async (latitude, longitude) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}shared/update-location`,
      {
        lat: latitude,
        lng: longitude,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const VehicleType = async (
  start_latitude,
  start_longitude,
  end_latitude,
  end_longitude,
  promo_code,
  ETA,
  distance_km,
) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}user/trip/vehicle-types`,
      {
        start_latitude,
        start_longitude,
        end_latitude,
        end_longitude,
        promo_code,
        ETA,
        distance_km,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    console.log('error in VehicleType',error?.response);
    throw handleApiError(error);
  }
};

export const getDistanceMatrixETA = async (startLocation, endLocation) => {
  try {
    const origin = `${startLocation.latitude},${startLocation.longitude}`;
    const destination = `${endLocation.latitude},${endLocation.longitude}`;
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin}&destinations=${destination}&key=${google_key}&departure_time=now`;

    const response = await externalApiClient.get(url);
    const element = response.data.rows[0]?.elements[0];

    if (response.data.status === 'OK' && element && element.status === 'OK') {
      const duration = element.duration?.value; // in seconds
      const distance = element.distance?.value; // in meters

      return {
        distance_meters: distance,
        distance_km: distance ? distance / 1000 : null,
        distance_text: element.distance?.text || '',
        duration_seconds: duration,
        duration_min: duration ? duration / 60 : null,
        duration_text: element.duration?.text || '',
        eta_minutes: duration ? duration / 60 : null,
      };
    }
    return null;
  } catch (err) {
    return null;
  }
};

export const CreateTrip = async (
  start_latitude,
  start_longitude,
  end_latitude,
  end_longitude,
  pickup_name,
  dropoff_name,
  vehicle_type_id,
  estimated_fare,
  original_fare,
  payment_method,
  distance_meters,
  distance_km,
  distance_text,
  duration_seconds,
  duration_min,
  duration_text,
) => {
  const data = {
    start_latitude,
    start_longitude,
    end_latitude,
    end_longitude,
    pickup_name,
    dropoff_name,
    vehicle_type_id,
    estimated_fare,
    original_fare,
    payment_method,
    distance_meters,
    distance_km,
    distance_text,
    duration_seconds,
    duration_min,
    duration_text,
    promo_code: '',
  };
  console.log('promo_code', data);
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}user/trip/request-trip`,
      {
        start_latitude,
        start_longitude,
        end_latitude,
        end_longitude,
        pickup_name,
        dropoff_name,
        vehicle_type_id,
        estimated_fare,
        original_fare,
        payment_method,
        distance_meters,
        distance_km,
        distance_text,
        duration_seconds,
        duration_min,
        duration_text,
        promo_code: '',
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    console.log('error in CreateTrip',error?.response);
    throw handleApiError(error);
  }
};

export const resendTrip = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}user/trip/resend-trip-notifications`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};
export const cancelTrip = async (
  trip_id,
  cancel_reason_id,
  cancel_reason_note,
) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}user/trip/cancel/${trip_id}`,
      { cancel_reason_id, cancel_reason_note },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const GetDriverTrip = async trip_id => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}user/trip/driver/${trip_id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const getTripData = async trip_id => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}user/trip/${trip_id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const getCancelReason = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}shared/cancel-reasons`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const getNearbyDriers = async location => {
  const token = await getToken();
  try {
    const response = await apiClient.get(
      `${host}user/trip/drivers/nearby?lat=${
        location?.lat || location?.latitude
      }&lng=${location?.lng || location?.longitude}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//rating

export const Rating = async (trip_id, rating, comment) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}shared/trips/${trip_id}/reviews`,
      {
        rating,
        comment,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//wallet

export const GetWallet = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}user/wallet`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const GetWalletHistory = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}user/wallet/transactions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const getPaymentURL = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}checkout/url`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.checkout_url;
  } catch (error) {
    throw handleApiError(error);
  }
};

//support

export const GetSupportTickets = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}tickets`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const CreateSupportTicket = async (
  title,
  description,
  priority,
  category,
) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}tickets`,
      { title, description, priority, category },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const sendMessage = async (ticketId, message) => {
  const token = await getToken();
  try {
    const response = await apiClient.post(
      `${host}tickets/${ticketId}/reply`,
      { message },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const GetCatigories = async () => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}tickets/categories`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

export const GetMessages = async ticketId => {
  const token = await getToken();
  try {
    const response = await apiClient.get(`${host}tickets/${ticketId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

//copoun

export const GetUsedCoupons = async (page = 1) => {
  const token = await getToken();
  try {
    const response = await apiClient.get(
      `${host}user/coupons/used?page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('response.data', response.data);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};
