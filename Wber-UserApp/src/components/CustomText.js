import React from 'react';
import { Text, StyleSheet } from 'react-native';

export const CustomText = ({ 
  children, 
  style, 
  variant = 'body',
  color,
  size,
  weight,
  align = 'left',
  ...props 
}) => {
  const textStyle = [
    styles.base,
    styles[variant],
    color && { color },
    size && { fontSize: size },
    weight && { fontWeight: weight },
    { textAlign: align },
    style,
  ];

  return (
    <Text style={textStyle} {...props}>
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    textAlign: 'right',
    fontFamily: 'BalooBhai2-Regular',
  },
  h1: {
    fontSize: 32,
    fontFamily: 'BalooBhai2-ExtraBold',
    color: '#000',
  },
  h2: {
    fontSize: 24,
    fontFamily: 'BalooBhai2-Bold',
    color: '#000',
  },
  h3: {
    fontSize: 20,
    fontFamily: 'BalooBhai2-SemiBold',
    color: '#000',
  },
  body: {
    fontSize: 16,
    fontFamily: 'BalooBhai2-Regular',
    color: '#333',
  },
  caption: {
    fontSize: 14,
    fontFamily: 'BalooBhai2-Medium',
    color: '#666',
  },
  small: {
    fontSize: 12,
    fontFamily: 'BalooBhai2-Regular',
    color: '#999',
  },
});