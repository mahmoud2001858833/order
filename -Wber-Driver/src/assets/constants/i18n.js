import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getStoreJsonData, storeJsonData } from '../Storage/storage';
import { I18nManager, NativeModules, Platform } from 'react-native';
import RNRestart from 'react-native-restart';

import en from './translations/en.json';
import ar from './translations/ar.json';

const getDeviceLanguage = () => {
  let locale = 'en'; // Default fallback
  
  try {
    if (Platform.OS === 'ios') {
      locale = NativeModules.SettingsManager?.settings?.AppleLocale || 
               NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] || 
               'en';
    } else {
      locale = NativeModules.I18nManager?.localeIdentifier || 'en';
    }
    
    console.log('Detected device locale:', locale);
  } catch (error) {
    console.log('Error detecting device language:', error);
    locale = 'en';
  }
  
  const languageCode = locale.split('-')[0].split('_')[0]
  
  const supportedLanguage = ['en', 'ar'].includes(languageCode) ? languageCode : 'en';
  console.log('Using language:', supportedLanguage);
  
  return supportedLanguage;
};

const resources = {
  en: {
    translation: en,
  },
  ar: {
    translation: ar,
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export const changeLanguage = async language => {
  const isRTL = language === 'ar';
  I18nManager.forceRTL(isRTL);
  await i18n.changeLanguage(language);
  await storeJsonData('appLanguage', language);
  await storeJsonData('rtl_initialized', false);
  RNRestart.restart();
};

export const resetToDeviceLanguage = async () => {
  try {
    await storeJsonData('appLanguage', null);
    
    const deviceLang = getDeviceLanguage();
    console.log('Resetting to device language:', deviceLang);
    
    await changeLanguage(deviceLang);
  } catch (error) {
    console.log('Error resetting to device language:', error);
  }
};

export const initializeLanguage = async () => {
  try {
    const rtlInitialized = await getStoreJsonData('rtl_initialized');
    const savedLang = await getStoreJsonData('appLanguage');
    const deviceLang = getDeviceLanguage();
    
    console.log('Saved language:', savedLang);
    console.log('Device language:', deviceLang);
    console.log('RTL initialized flag:', rtlInitialized);
    
    const language = savedLang || deviceLang;
    const isRTL = language === 'ar';

    I18nManager.allowRTL(true);
    
    if (rtlInitialized) {
      console.log('RTL already initialized, skipping RTL check');
      await i18n.changeLanguage(language);
      
      if (!savedLang) {
        await storeJsonData('appLanguage', language);
        console.log('Saved device language as preference:', language);
      }
      return;
    }

    const currentRTL = I18nManager.isRTL;
    const needsRTLChange = currentRTL !== isRTL;

    console.log('Current RTL:', currentRTL, 'Needed RTL:', isRTL, 'Needs change:', needsRTLChange);

    if (needsRTLChange) {
      I18nManager.forceRTL(isRTL);
      await i18n.changeLanguage(language);
      
      await storeJsonData('rtl_initialized', true);
      
      if (!savedLang) {
        await storeJsonData('appLanguage', language);
        console.log('Saved device language as preference:', language);
      }
      
      console.log('RTL state changed, restarting app');
      RNRestart.restart();
      return;
    }

    await storeJsonData('rtl_initialized', true);
    await i18n.changeLanguage(language);

    if (!savedLang) {
      await storeJsonData('appLanguage', language);
      console.log('Saved device language as preference:', language);
    }
  } catch (error) {
    console.log('Error loading saved language:', error);
    try {
      const deviceLang = getDeviceLanguage();
      await i18n.changeLanguage(deviceLang);
      await storeJsonData('rtl_initialized', true);
    } catch (fallbackError) {
      console.log('Error setting fallback language:', fallbackError);
    }
  }
};

export const forceDeviceLanguage = async () => {
  try {
    await storeJsonData('appLanguage', null);
    await storeJsonData('rtl_initialized', false);
    
    const deviceLang = getDeviceLanguage();
    console.log('Forcing device language:', deviceLang);
    
    const isRTL = deviceLang === 'ar';
    I18nManager.forceRTL(isRTL);
    await i18n.changeLanguage(deviceLang);
    
    RNRestart.restart();
  } catch (error) {
    console.log('Error forcing device language:', error);
  }
};

export default i18n;
