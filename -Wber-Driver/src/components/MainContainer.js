import React from 'react';
import { StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { colors } from '../assets/style/colors';

export const MainContainer = ({
  children,
  backgroundColor = colors.primary,
}) => {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      {/* <StatusBar barStyle="dark-content" backgroundColor={backgroundColor} /> */}
      <StatusBar hidden />
      {children}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
