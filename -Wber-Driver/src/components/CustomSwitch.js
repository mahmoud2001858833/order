/* eslint-disable react-native/no-inline-styles */
import React, { useState, useRef, useEffect } from 'react';
import { TouchableOpacity, Animated, StyleSheet, View } from 'react-native';
import { colors } from '../assets/style/colors';
import { CustomText } from './CustomText';
import { scale } from '../assets/style/ScreenSize';
import { useAppTranslation } from '../context/useTranslation';

export const CustomSwitch = ({
  value = false,
  onValueChange,
  disabled = false,
  size = 'medium',
  activeColor = colors.primary,
  inactiveColor = '#E5E5E5',
  backgroundColor = '#FFFFFF',
  style,
  ...props
}) => {
  const { t } = useAppTranslation();
  const [isEnabled, setIsEnabled] = useState(value);
  const animatedValue = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    setIsEnabled(value);
    Animated.timing(animatedValue, {
      toValue: value ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [value, animatedValue]);

  const toggleSwitch = () => {
    if (disabled) return;

    const newValue = !isEnabled;
    setIsEnabled(newValue);

    Animated.timing(animatedValue, {
      toValue: newValue ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();

    onValueChange?.(newValue);
  };

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return {
          width: 40,
          height: 24,
          thumbSize: 20,
          padding: 2,
        };
      case 'large':
        return {
          width: 60,
          height: 36,
          thumbSize: 32,
          padding: 2,
        };
      default: // medium
        return {
          width: 50,
          height: 30,
          thumbSize: 26,
          padding: 2,
        };
    }
  };

  const sizeConfig = getSizeConfig();

  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [
      sizeConfig.padding,
      sizeConfig.width - sizeConfig.thumbSize - sizeConfig.padding,
    ],
  });

  const thumbColor = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [inactiveColor, activeColor],
  });
  const thumbBorderColor = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [activeColor, inactiveColor],
  });

  return (
    <View style={styles.switchContainerInner}>
      <View style={styles.switchContainer}>
        <TouchableOpacity
          onPress={toggleSwitch}
          disabled={disabled}
          activeOpacity={0.8}
          style={[style]}
          {...props}
        >
          <Animated.View
            style={[
              styles.switchContainer,
              {
                width: sizeConfig.width,
                height: sizeConfig.height,
                backgroundColor,
                opacity: disabled ? 0.5 : 1,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.thumb,
                {
                  width: sizeConfig.thumbSize,
                  height: sizeConfig.thumbSize,
                  backgroundColor: thumbColor,
                  borderColor: thumbBorderColor,
                  borderWidth: 2,
                  transform: [{ translateX }],
                },
              ]}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
      <CustomText size={14} color="#FFFFFF" align="center">
        {value ? t('components.customSwitch.online') : t('components.customSwitch.offline')}
      </CustomText>
    </View>
  );
};

const styles = StyleSheet.create({
  switchContainerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(10),
    marginTop: scale(10),
    direction: 'ltr',
  },
  switchContainer: {
    borderRadius: 20,
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  thumb: {
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
});
