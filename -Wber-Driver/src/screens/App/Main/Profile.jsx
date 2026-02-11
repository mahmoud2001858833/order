import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { MainContainer, CustomText, CustomHeader } from '../../../components';
import { scale, fontScale } from '../../../assets/style/ScreenSize';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { removeStoreData } from '../../../assets/Storage/storage';
import Restart from 'react-native-restart';
import { useAppTranslation } from '../../../context/useTranslation';
import { DeleteAccount, logout } from '../../../hook/api';

const Profile = ({ navigation }) => {
  const { t, isRTL } = useAppTranslation();
  const profileOptions = [
    {
      id: '1',
      title: t('profile.personalInformation'),
      icon: 'person',
      description: t('profile.personalInformationDescription'),
      onPress: () => {
        navigation.navigate('PersonalInformation');
      },
    },
    {
      id: '2',
      title: t('profile.changeLanguage'),
      icon: 'language',
      description: t('profile.changeLanguageDescription'),
      onPress: () => {
        navigation.navigate('ChangeLanguage');
      },
    },
    {
      id: '3',
      title: t('profile.changePassword'),
      icon: 'lock',
      description: t('profile.changePasswordDescription'),
      onPress: () => {
        navigation.navigate('ChangePassword');
      },
    },
    {
      id: '4',
      title: t('profile.subscribe'),
      icon: 'subscriptions',
      description: t('profile.subscribeDescription'),
      onPress: () => {
        navigation.navigate('Subscribe');
      },
    },
    {
      id: '5',
      title: t('profile.privacyPolicy'),
      icon: 'privacy-tip',
      description: t('profile.privacyPolicyDescription'),
      onPress: () => {
        navigation.navigate('PrivacyPolicy');
      },
    },
    {
      id: '6',
      title: t('profile.contactUs'),
      icon: 'support',
      description: t('profile.contactUsDescription'),
      onPress: () => {
        navigation.navigate('MainPage');
      },
    },
    {
      id: '7',
      title: t('profile.deleteAccount'),
      icon: 'delete',
      description: t('profile.deleteAccountDescription'),
      isDestructive: true,
      onPress: () => {
        Alert.alert(
          t('profile.deleteAccountTitle'),
          t('profile.deleteAccountMessage'),
          [
            {
              text: t('profile.cancel'),
              style: 'cancel',
            },
            {
              text: t('profile.delete'),
              style: 'destructive',
              onPress: () => {
                handleDeleteAccount();
              },
            },
          ],
        );
      },
    },
  ];

  const getIconColor = (iconName, isDestructive) => {
    if (isDestructive) return '#F44336';

    switch (iconName) {
      case 'person':
        return '#2196F3';
      case 'language':
        return '#4CAF50';
      case 'lock':
        return '#FF9800';
      case 'privacy-tip':
        return '#9C27B0';
      case 'support':
        return '#00BCD4';
      case 'delete':
        return '#F44336';
      default:
        return '#666666';
    }
  };

  const renderProfileOption = option => (
    <TouchableOpacity
      key={option.id}
      style={styles.optionItem}
      onPress={option.onPress}
      activeOpacity={0.7}
    >
      <View style={styles.optionContent}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor:
                getIconColor(option.icon, option.isDestructive) + '20',
            },
          ]}
        >
          <Icon
            name={option.icon}
            size={scale(20)}
            color={getIconColor(option.icon, option.isDestructive)}
          />
        </View>
        <View style={styles.textContent}>
          <CustomText
            style={[
              styles.optionText,
              option.isDestructive && styles.destructiveText,
            ]}
          >
            {option.title}
          </CustomText>
          <CustomText style={styles.optionDescription}>
            {option.description}
          </CustomText>
        </View>
      </View>
      <Icon
        name={isRTL ? 'arrow-back-ios' : 'arrow-forward-ios'}
        size={scale(16)}
        color="#9E9E9E"
      />
    </TouchableOpacity>
  );

  const remove = () => {
    removeStoreData('is_Auth');
    Restart.restart();
  };

  const handleDelete = async () => {
    try {
      const response = await DeleteAccount();
      console.log('DeleteAccount response:', response);
      remove();
    } catch (error) {
      console.log('DeleteAccount error:', error);
      remove;
    }
  };
  const Logout = async () => {
    try {
      const response = await logout();
      console.log('Logout response:', response);
      remove();
    } catch (error) {
      console.log('Logout error:', error);
      remove;
    }
  };

  const handleLogout = () => {
    Alert.alert(t('profile.logoutTitle'), t('profile.logoutMessage'), [
      { text: t('profile.cancel'), style: 'cancel' },
      {
        text: t('profile.logout'),
        style: 'destructive',
        onPress: () => {
          Logout();
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('profile.deleteAccountTitle'),
      t('profile.deleteAccountMessage'),
      [
        { text: t('profile.cancel'), style: 'cancel' },
        {
          text: t('profile.delete'),
          style: 'destructive',
          onPress: () => {
            handleDelete();
          },
        },
      ],
    );
  };

  return (
    <MainContainer backgroundColor="#F8F9FA">
      <View style={styles.container}>
        {/* Header */}
        <CustomHeader title={t('profile.title')} showBackButton={false} />

        <ScrollView
          style={styles.listContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.optionsContainer}>
            {profileOptions.map(renderProfileOption)}
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <View style={styles.logoutContent}>
              <Icon name="logout" size={scale(20)} color="#F44336" />
              <CustomText style={styles.logoutText}>
                {t('profile.logout')}
              </CustomText>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: scale(16),
  },
  scrollContent: {
    paddingBottom: scale(100),
  },
  optionsContainer: {
    paddingTop: scale(20),
  },
  optionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    marginHorizontal: scale(4),
    marginBottom: scale(12),
    paddingHorizontal: scale(16),
    paddingVertical: scale(16),
    borderWidth: 1,
    borderColor: '#F0F0F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: scale(5),
  },
  iconContainer: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(16),
  },
  textContent: {
    flex: 1,
  },
  optionText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#333333',
    marginBottom: scale(2),
  },
  destructiveText: {
    color: '#F44336',
  },
  optionDescription: {
    fontSize: fontScale(12),
    fontFamily: 'BalooBhai2-Regular',
    color: '#9E9E9E',
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    marginHorizontal: scale(4),
    marginTop: scale(30),
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  logoutContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scale(18),
  },
  logoutText: {
    fontSize: fontScale(16),
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#F44336',
    marginLeft: scale(8),
  },
});

export default Profile;
