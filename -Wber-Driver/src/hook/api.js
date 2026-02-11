import {
  getStoreJsonData,
  removeStoreData,
  storeJsonData,
} from '../assets/Storage/storage';
import { host } from './host';
import axios from 'axios';
import { Platform } from 'react-native';

const handleApiError = error => {
  console.log('error in handle api error', error?.response?.data?.message);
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
  // console.log('Retrieved token:', token);
  return token;
};

const getDeviceType = async () => {
  const type = Platform.OS;
  if (!type) {
    throw new Error('DeviceType not found');
  }
  // console.log('Retrieved token:', token);
  return type;
};

//Auth

export const Loginuser = async (phone, password) => {
  console.log('Loginuser', phone, password);
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  try {
    const response = await axios.post(`${host}driver/login`, {
      phone,
      password,
      token: fcmToken,
      platform: deviceType,
    });
    console.log('4444444444', response.data);
    const token = response.data.token;
    await storeJsonData('driver_id', response.data.user.id);
    await saveToken(token);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);

    // Optional: handle driver profile missing
    if (
      error?.response?.data?.errors?.driver?.[0]?.includes(
        'Driver profile not found',
      )
    ) {
      await saveToken(error?.response?.data?.errors?.token?.[0]);
    }

    // ALWAYS throw an object
    throw (
      error?.response?.data ?? { message: 'Something went wrong', errors: {} }
    );
  }
};

export const Signup = async (name, phone, password, password_confirmation) => {
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  try {
    const response = await axios.post(`${host}driver/register`, {
      name,
      phone,
      country_id: 1,
      password,
      password_confirmation,
      token: fcmToken,
      platform: deviceType,
    });
    console.log('4444444444', response);
    return response;
  } catch (error) {
    console.log('new log: ', error?.response);
    throw error?.response?.data;
  }
};

export const SignupStep2 = async ({
  driver_profile: {
    id_card_front,
    id_card_back,
    license_front,
    license_back,
    vehicle_license_front,
    vehicle_license_back,
    non_conviction_certificate,
    interior_front_seats,
    interior_back_seats,
    exterior_front_side,
    exterior_back_side,
  },
  avatar,
  vehicle: { vehicle_type_id, color, license_plate, model },
}) => {
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  const token = await getToken();
  try {
    const formData = new FormData();

    // driver_profile images
    if (id_card_front)
      formData.append('driver_profile[id_card_front]', {
        uri: id_card_front.uri,
        type: id_card_front.type || 'image/jpeg',
        name: id_card_front.fileName || 'id_card_front.jpg',
      });

    if (id_card_back)
      formData.append('driver_profile[id_card_back]', {
        uri: id_card_back.uri,
        type: id_card_back.type || 'image/jpeg',
        name: id_card_back.fileName || 'id_card_back.jpg',
      });

    if (license_front)
      formData.append('driver_profile[license_front]', {
        uri: license_front.uri,
        type: license_front.type || 'image/jpeg',
        name: license_front.fileName || 'license_front.jpg',
      });

    if (license_back)
      formData.append('driver_profile[license_back]', {
        uri: license_back.uri,
        type: license_back.type || 'image/jpeg',
        name: license_back.fileName || 'license_back.jpg',
      });

    if (vehicle_license_front)
      formData.append('driver_profile[vehicle_license_front]', {
        uri: vehicle_license_front.uri,
        type: vehicle_license_front.type || 'image/jpeg',
        name: vehicle_license_front.fileName || 'vehicle_license_front.jpg',
      });

    if (vehicle_license_back)
      formData.append('driver_profile[vehicle_license_back]', {
        uri: vehicle_license_back.uri,
        type: vehicle_license_back.type || 'image/jpeg',
        name: vehicle_license_back.fileName || 'vehicle_license_back.jpg',
      });

    if (non_conviction_certificate)
      formData.append('driver_profile[non_conviction_certificate]', {
        uri: non_conviction_certificate.uri,
        type: non_conviction_certificate.type || 'image/jpeg',
        name:
          non_conviction_certificate.fileName ||
          'non_conviction_certificate.jpg',
      });

    if (interior_front_seats)
      formData.append('driver_profile[interior_front_seats]', {
        uri: interior_front_seats.uri,
        type: interior_front_seats.type || 'image/jpeg',
        name: interior_front_seats.fileName || 'interior_front_seats.jpg',
      });

    if (interior_back_seats)
      formData.append('driver_profile[interior_back_seats]', {
        uri: interior_back_seats.uri,
        type: interior_back_seats.type || 'image/jpeg',
        name: interior_back_seats.fileName || 'interior_back_seats.jpg',
      });

    if (exterior_front_side)
      formData.append('driver_profile[exterior_front_side]', {
        uri: exterior_front_side.uri,
        type: exterior_front_side.type || 'image/jpeg',
        name: exterior_front_side.fileName || 'exterior_front_side.jpg',
      });

    if (exterior_back_side)
      formData.append('driver_profile[exterior_back_side]', {
        uri: exterior_back_side.uri,
        type: exterior_back_side.type || 'image/jpeg',
        name: exterior_back_side.fileName || 'exterior_back_side.jpg',
      });

    // avatar
    if (avatar)
      formData.append('avatar', {
        uri: avatar.uri,
        type: avatar.type || 'image/jpeg',
        name: avatar.fileName || 'avatar.jpg',
      });

    // other fields
    formData.append('vehicle[vehicle_type_id]', vehicle_type_id);
    formData.append('vehicle[color]', color);
    formData.append('vehicle[license_plate]', license_plate);
    formData.append('vehicle[model]', model);
    formData.append('fcm_token', fcmToken);
    formData.append('device_type', deviceType);

    const response = await axios.post(
      `${host}driver/complete-registration`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    console.log('✅ Upload Success:', response.data);
    return response.data;
  } catch (error) {
    console.log('❌ Upload Error:', error?.response);
    throw error?.response?.data || error;
  }
};

export const verifyOTP = async (phone, otp) => {
  console.log('ksflaksdflaskdflskdf', phone, otp);
  const fcmToken = await getFCMToken();
  const deviceType = await getDeviceType();
  console.log('ksflaksdflaskdflskdf', `${host}driver/verify-otp`, {
    phone,
    otp,
    token: fcmToken,
    platform: deviceType,
  });
  try {
    const response = await axios.post(`${host}driver/verify-otp`, {
      phone,
      otp,
      token: fcmToken,
      platform: deviceType,
    });
    console.log('4444444444', response.data);
    const token2 = response.data?.token;
    await saveToken(token2);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response);
    throw handleApiError(error);
  }
};

export const ResendOTP = async phone => {
  try {
    const response = await axios.post(`${host}driver/resend-otp`, {
      phone,
    });
    console.log('4444444444', response.data);
    const token2 = response.data;
    return token2;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const ForgetPassword = async phone => {
  try {
    const response = await axios.post(`${host}driver/forget-password`, {
      phone,
    });
    console.log('4444444444', response.data);
    const token2 = response.data;
    return token2;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const ResetPassword = async (
  phone,
  password,
  password_confirmation,
  otp,
) => {
  try {
    const response = await axios.post(`${host}driver/reset-password`, {
      phone,
      password,
      password_confirmation,
      otp,
    });
    console.log('4444444444', response.data);
    const token2 = response.data;
    return token2;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const Countries = async () => {
  try {
    const response = await axios.get(`${host}countries`);
    console.log('get countries ::', response.data.countries);
    return response.data.countries;
  } catch (error) {
    console.log('new log countries:', error);
    throw handleApiError(error);
  }
};

export const logout = async () => {
  const token = await getToken();
  const fcmToken = await getFCMToken();
  try {
    const response = await axios.post(
      `${host}driver/logout`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Device-Token': fcmToken,
        },
      },
    );
    console.log('logout ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const DeleteAccount = async () => {
  const token = await getToken();
  try {
    const response = await axios.delete(`${host}driver/delete`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
    console.log('delete account ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const Cartypes = async () => {
  try {
    const response = await axios.get(`${host}get-car-type`);
    console.log('get cartypes ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

//notificaton
export const GetNotifications = async page => {
  const token = await getToken();
  try {
    const response = await axios.get(
      `${host}get-all-notification/page/${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('get notifications ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const ReadNotification = async id => {
  const token = await getToken();
  try {
    const response = await axios.patch(
      `${host}notifications/${id}/read`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('read notification ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const ReadAllNotification = async () => {
  const token = await getToken();
  try {
    const response = await axios.patch(
      `${host}notifications/read-all`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('read all notification ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

//Driver
export const GetDriverProfile = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}user`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get driver profile ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const UpdateProfile = async data => {
  const token = await getToken();
  try {
    const hasFile =
      data.avatar &&
      typeof data.avatar === 'string' &&
      data.avatar.startsWith('file://');

    let requestData;
    let headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    };

    if (hasFile) {
      // Use FormData for file uploads
      requestData = new FormData();

      console.log('Preparing avatar upload with URI:', data.avatar);

      // Add avatar file
      requestData.append('avatar', {
        uri: data.avatar,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      });

      // Add other fields
      Object.keys(data).forEach(key => {
        if (
          key !== 'avatar' &&
          data[key] !== null &&
          data[key] !== undefined &&
          data[key] !== ''
        ) {
          requestData.append(key, data[key]);
        }
      });

      headers['Content-Type'] = 'multipart/form-data';
      console.log('Using FormData for profile update with avatar');
    } else {
      // Use JSON for regular updates (no file)
      requestData = {};
      Object.keys(data).forEach(key => {
        if (
          key !== 'avatar' &&
          data[key] !== null &&
          data[key] !== undefined &&
          data[key] !== ''
        ) {
          requestData[key] = data[key];
        }
      });

      headers['Content-Type'] = 'application/json';
      console.log('Using JSON for profile update without avatar');
    }

    console.log('Update profile request data:', requestData);

    const response = await axios.post(`${host}driver/update`, requestData, {
      headers,
    });

    console.log('update profile success::', response.data);
    return response.data;
  } catch (error) {
    console.log('update profile error:', error?.response?.data || error);
    throw handleApiError(error);
  }
};

export const changePassword = async (
  currentPassword,
  newPassword,
  confirmPassword,
) => {
  const token = await getToken();
  try {
    const response = await axios.put(
      `${host}driver/password`,
      {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    );
    console.log('change password ::', response.data);
    return response.data;
  } catch (error) {
    console.log('change password error:', error?.response);
    throw handleApiError(error);
  }
};

export const DailyInfo = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/summary`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get driver Summary ::', response.data);
    return response.data.summary;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const Online = async status => {
  const token = await getToken();

  try {
    const response = await axios.put(
      `${host}driver/${status}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('response online', response);
    return response;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const Status = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/status`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('response Status :', response);
    return response.data.status;
  } catch (error) {
    console.log('status error :', error);
  }
};

//wallet
export const GetWallet = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/wallet/balance`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get wallet ::', response.data.data);
    return response.data.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const GetWalletHistory = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/wallet/transactions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get wallet history ::', response.data.data.transactions);
    return response.data.data.transactions;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const RechargeWallet = async code => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/wallet/redeem-code`,
      {
        code,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('recharge wallet ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

//history
export const GetHistory = async (page, status) => {
  const token = await getToken();
  try {
    const response = await axios.get(
      `${host}shared/trip-history?page=${page}&status=${status}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('get history ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

//trip

export const GetTrip = async id => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/trip/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get trip ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error);
    throw handleApiError(error);
  }
};

export const CancelTrip = async id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/trip/cancel/${id}`,
      { cancelled_by: 'Driver' },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('cancel trip ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const AcceptTrip = async id => {
  console.log('accept trip ::', id);
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/trip/accept/${id}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    );
    console.log('accept trip ::', response.data);

    // Validate response data
    if (typeof response.data === 'string') {
      try {
        // Try to parse if it's a JSON string
        const parsedData = JSON.parse(response.data);
        return parsedData;
      } catch (parseError) {
        console.error('Failed to parse response data:', parseError);
        throw new Error('Invalid server response format');
      }
    }

    return response.data;
  } catch (error) {
    console.log('AcceptTrip error:', error?.response?.data);
    console.log('AcceptTrip error status:', error?.response?.status);
    console.log('AcceptTrip error message:', error?.message);

    // Handle specific error cases
    if (error?.response?.data && typeof error.response.data === 'string') {
      // If the error response is a string, it might be HTML or malformed JSON
      console.error('Server returned non-JSON response:', error.response.data);
      throw new Error('Server response error. Please try again.');
    }

    throw handleApiError(error);
  }
};

export const StartTrip = async id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/trip/start/${id}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('start trip ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const EndTrip = async id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/trip/end/${id}`,
      {
        final_fare: 21,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('end trip ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

export const GetTripArrivalTime = async id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/message/${id}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('get trip distance ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log:', error?.response);
    throw handleApiError(error);
  }
};

//support

export const GetSupportTickets = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}tickets`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('GetSupportTickets::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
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
    const response = await axios.post(
      `${host}tickets`,
      { title, description, priority, category },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('4444444444', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const sendMessage = async (ticketId, message) => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}tickets/${ticketId}/reply`,
      { message },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('4444444444', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const GetCatigories = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}tickets/categories`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('4444444444', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const GetMessages = async ticketId => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}tickets/${ticketId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('4444444444', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

//subscribe
export const GetSubscribe = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/subscription/plans`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get subscribe ::', response.data);
    return response.data.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const GetClickInfo = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/cliqs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get click info ::', response.data);
    return response.data.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const GetSubscribeStatus = async () => {
  const token = await getToken();
  try {
    const response = await axios.get(`${host}driver/subscription/active`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('get subscribe status ::', response.data);
    return response.data.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

// payment

export const GetPayment = async subscription_id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/subscription/pay`,
      { subscription_id },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('get payment methods ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};

export const SuccessPayment = async session_id => {
  const token = await getToken();
  try {
    const response = await axios.post(
      `${host}driver/subscription/verify`,
      { session_id },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    console.log('get payment methods ::', response.data);
    return response.data;
  } catch (error) {
    console.log('new log: ', error?.response?.data);
    throw handleApiError(error);
  }
};
