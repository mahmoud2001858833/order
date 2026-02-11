import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { CustomText } from './CustomText';
import { scale, fontScale } from '../assets/style/ScreenSize';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAppTranslation } from '../context/useTranslation';

export const CustomHeader = ({
  title,
  onBackPress,
  showBackButton = true,
  rightComponent,
  backgroundColor = '#FFFFFF',
  titleColor = '#000',
  iconColor = '#000',
  style,
}) => {
  const { isRTL } = useAppTranslation();
  return (
    <View style={[styles.container, { backgroundColor }, style]}>
      <View style={styles.content}>
        <View style={styles.leftSide}>
          {showBackButton && onBackPress ? (
            <TouchableOpacity style={styles.backButton} onPress={onBackPress}>
              <Icon name={isRTL ? "chevron-forward" : "chevron-back"} size={24} color={iconColor} />
            </TouchableOpacity>
          ) : (
            <View style={styles.placeholder} />
          )}
        </View>

        <View style={styles.center}>
          <CustomText style={[styles.title, { color: titleColor }]} numberOfLines={1}>
            {title}
          </CustomText>
        </View>

        <View style={styles.rightSide}>
          {rightComponent || <View style={styles.placeholder} />}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: scale(40),
    paddingBottom: scale(20),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(20),
    minHeight: scale(44),
  },
  leftSide: {
    width: scale(44),
    alignItems: 'flex-start',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: scale(10),
  },
  rightSide: {
    width: scale(44),
    alignItems: 'flex-end',
  },
  backButton: {
    padding: scale(5),
    borderRadius: scale(20),
  },
  title: {
    fontSize: fontScale(20),
    fontFamily: 'BalooBhai2-Bold',
    textAlign: 'center',
  },
  placeholder: {
    width: scale(34),
    height: scale(34),
  },
});

export default CustomHeader;
