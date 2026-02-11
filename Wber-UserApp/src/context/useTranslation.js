import {useTranslation} from 'react-i18next';
import {I18nManager} from 'react-native';

export const useAppTranslation = () => {
  const {t, i18n} = useTranslation();

  // Use I18nManager.isRTL for consistent RTL detection
  const isRTL = I18nManager.isRTL;

  return {
    t,
    i18n,
    isRTL,
    currentLanguage: i18n.language,
  };
};
