import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { CustomText } from './CustomText';
import { useAppTranslation } from '../context';

export const CustomHeader = ({
  navigation,
  title,
  showBackButton = true,
  rightIcon,
  rightIconPress,
  backgroundColor = '#FFFFFF',
  titleColor = '#000',
}) => {
  const { isRTL } = useAppTranslation();
  const handleGoBack = () => {
    navigation.goBack();
  };

  return (
    <View style={[styles.header, { backgroundColor }]}>
      {showBackButton && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleGoBack}
          activeOpacity={0.7}
        >
          <Icon name={isRTL ? "chevron-forward" : "chevron-back"} size={28} color={titleColor} />
        </TouchableOpacity>
      )}
      
      <CustomText variant="h2" style={[styles.headerTitle, { color: titleColor }]}>
        {title}
      </CustomText>

      {rightIcon ? (
        <TouchableOpacity
          style={styles.rightButton}
          onPress={rightIconPress}
          activeOpacity={0.7}
        >
          <Icon name={rightIcon} size={24} color={titleColor} />
        </TouchableOpacity>
      ) : (
        <View style={styles.headerSpacer} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    marginTop: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  rightButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

