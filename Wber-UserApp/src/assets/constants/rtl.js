/* eslint-disable no-shadow */
import {I18nManager} from 'react-native';

export const isRTL = () => {
  return I18nManager.isRTL;
};

export const setRTL = isRTL => {
  I18nManager.forceRTL(isRTL);
};

export const getFlexDirection = (defaultDirection = 'row') => {
  return isRTL() ? `${defaultDirection}-reverse` : defaultDirection;
};

export const getTextAlign = (defaultAlign = 'left') => {
  if (isRTL()) {
    return defaultAlign === 'left'
      ? 'right'
      : defaultAlign === 'right'
      ? 'left'
      : defaultAlign;
  }
  return defaultAlign;
};

export const getMarginStart = value => {
  return isRTL() ? {marginRight: value} : {marginLeft: value};
};

export const getMarginEnd = value => {
  return isRTL() ? {marginLeft: value} : {marginRight: value};
};

export const getPaddingStart = value => {
  return isRTL() ? {paddingRight: value} : {paddingLeft: value};
};

export const getPaddingEnd = value => {
  return isRTL() ? {paddingLeft: value} : {paddingRight: value};
};

// Additional helper functions for better RTL support
export const getAlignSelf = (defaultAlign = 'flex-start') => {
  return isRTL() ? 'flex-end' : defaultAlign;
};

export const getJustifyContent = (defaultJustify = 'flex-start') => {
  if (isRTL()) {
    return defaultJustify === 'flex-start'
      ? 'flex-end'
      : defaultJustify === 'flex-end'
      ? 'flex-start'
      : defaultJustify;
  }
  return defaultJustify;
};