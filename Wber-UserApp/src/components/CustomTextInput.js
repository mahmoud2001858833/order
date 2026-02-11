/* eslint-disable react-native/no-inline-styles */
import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { CountryPicker } from 'react-native-country-codes-picker';
import { CustomText } from './CustomText';
import { useAppTranslation } from '../context/useTranslation';
import { colors } from '../assets/style/colors';

export const CustomTextInput = ({
  placeholder,
  value,
  onChangeText,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
  style,
  inputStyle,
  iconStyle,
  editable = true,
  multiline = false,
  numberOfLines = 1,
  // Country picker props
  showCountryPicker = false,
  countryCode = '+962',
  onCountryCodeChange,
  ...props
}) => {
  const { isRTL } = useAppTranslation();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState({
    code: countryCode,
    flag: '🇯🇴',
    name: 'Jordan',
  });

  const handleCountrySelect = country => {
    setSelectedCountry({
      code: country.dial_code,
      flag: country.flag,
      name: country.name.en,
    });
    if (onCountryCodeChange) {
      onCountryCodeChange(country.dial_code);
    }
  };

  return (
    <View
      style={[
        styles.container,
        isFocused && styles.focused,
        !editable && styles.disabled,
        style,
        showCountryPicker && styles.containerCountryPicker,
        { flexDirection: isRTL ? 'row-reverse' : 'row' },
      ]}
    >
      {icon && <View style={[styles.iconContainer, iconStyle]}>{icon}</View>}

      {showCountryPicker && (
        <TouchableOpacity
          style={styles.countryPickerButton}
          onPress={() => setShowPicker(true)}
        >
          <CustomText size={20}>{selectedCountry.flag}</CustomText>
          <CustomText size={14} style={styles.countryCode}>
            {selectedCountry.code}
          </CustomText>
        </TouchableOpacity>
      )}

      <TextInput
        style={[
          styles.input,
          showCountryPicker && styles.inputWithPicker,
          inputStyle,
          { textAlign: isRTL ? 'right' : 'left' },
        ]}
        placeholder={placeholder}
        placeholderTextColor="#999"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry && !isPasswordVisible}
        keyboardType={keyboardType}
        editable={editable}
        multiline={multiline}
        numberOfLines={numberOfLines}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        {...props}
      />

      {secureTextEntry && (
        <TouchableOpacity
          style={styles.eyeIcon}
          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
        >
          <CustomText size={18}>{isPasswordVisible ? '👁️' : '👁️‍🗨️'}</CustomText>
        </TouchableOpacity>
      )}

      <CountryPicker
        show={showPicker}
        pickerButtonOnPress={item => {
          handleCountrySelect(item);
          setShowPicker(false);
        }}
        onBackdropPress={() => setShowPicker(false)}
        style={{
          modal: {
            height: 500,
          },
        }}
        searchMessage="ابحث عن دولة"
        lang="en"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 30,
    paddingHorizontal: 15,
    marginBottom: 15,
    minHeight: 55,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  focused: {
    borderColor: colors.primary,
    elevation: 5,
  },
  disabled: {
    backgroundColor: '#F5F5F5',
    opacity: 0.7,
  },
  containerCountryPicker: {},
  iconContainer: {
    width: 40,
    height: 40,
    backgroundColor: '#3D3F4D',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'BalooBhai2-Regular',
    color: '#333',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  inputWithPicker: {
    paddingRight: 80,
  },
  eyeIcon: {
    paddingHorizontal: 10,
  },
  countryPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 5,
  },
  countryCode: {
    color: '#333',
    fontFamily: 'BalooBhai2-SemiBold',
  },
});
