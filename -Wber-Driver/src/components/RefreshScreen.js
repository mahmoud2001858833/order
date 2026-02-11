import React, { useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { MainContainer } from './MainContainer';
import { CustomText } from './CustomText';
import { CustomButton } from './CustomButton';
import { colors } from '../assets/style/colors';
import { scale, fontScale } from '../assets/style/ScreenSize';

export const RefreshScreen = ({
  onRefresh,
  loading = false,
  title = 'Pull to Refresh',
  subtitle = 'Tap the button below to refresh',
  buttonText = 'Refresh',
  showButton = true,
  icon = 'refresh',
  backgroundColor = colors.white,
}) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (loading) {
      // Rotation animation
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ).start();

      // Scale pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      rotateAnim.setValue(0);
      scaleAnim.setValue(1);
    }

    // Background pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [loading, rotateAnim, scaleAnim, pulseAnim]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.1],
  });

  return (
    <MainContainer backgroundColor={backgroundColor}>
      <View style={styles.container}>
        {/* Background decorative circles */}
        <View style={styles.backgroundCircles}>
          <Animated.View
            style={[
              styles.circleOuter,
              {
                transform: [{ scale: pulseScale }],
                opacity: pulseOpacity,
              },
            ]}
          />
          <View style={styles.circleMiddle} />
          <View style={styles.circleInner} />
        </View>

        {/* Main content */}
        <View style={styles.content}>
          {/* Animated icon container */}
          <TouchableOpacity
            onPress={!loading ? onRefresh : null}
            activeOpacity={0.8}
            disabled={loading}
          >
            <Animated.View
              style={[
                styles.iconContainer,
                {
                  transform: [
                    { rotate: loading ? spin : '0deg' },
                    { scale: scaleAnim },
                  ],
                },
              ]}
            >
              <View style={styles.iconInner}>
                <Icon
                  name={icon}
                  size={scale(48)}
                  color={colors.white}
                />
              </View>
            </Animated.View>
          </TouchableOpacity>

          {/* Title */}
          <CustomText style={styles.title} align="center">
            {loading ? 'Refreshing...' : title}
          </CustomText>

          {/* Subtitle */}
          <CustomText style={styles.subtitle} align="center">
            {loading ? 'Please wait while we update your data' : subtitle}
          </CustomText>

          {/* Refresh button */}
          {showButton && !loading && (
            <View style={styles.buttonContainer}>
              <CustomButton
                title={buttonText}
                onPress={onRefresh}
                loading={loading}
                style={styles.refreshButton}
                icon={
                  <Icon
                    name="refresh"
                    size={scale(20)}
                    color={colors.white}
                    style={styles.buttonIcon}
                  />
                }
              />
            </View>
          )}

          {/* Loading dots */}
          {loading && (
            <View style={styles.loadingDots}>
              <LoadingDot delay={0} />
              <LoadingDot delay={200} />
              <LoadingDot delay={400} />
            </View>
          )}
        </View>

        {/* Bottom wave decoration */}
        <View style={styles.waveContainer}>
          <View style={styles.wave} />
        </View>
      </View>
    </MainContainer>
  );
};

// Animated loading dot component
const LoadingDot = ({ delay }) => {
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const startAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animValue, {
            toValue: 1,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(animValue, {
            toValue: 0,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };
    startAnimation();
  }, [animValue, delay]);

  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const opacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.white,
  },
  backgroundCircles: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleOuter: {
    position: 'absolute',
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    backgroundColor: colors.primary,
  },
  circleMiddle: {
    position: 'absolute',
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: `${colors.primary}15`,
  },
  circleInner: {
    position: 'absolute',
    width: scale(140),
    height: scale(140),
    borderRadius: scale(70),
    backgroundColor: `${colors.primary}25`,
  },
  content: {
    alignItems: 'center',
    zIndex: 1,
  },
  iconContainer: {
    width: scale(100),
    height: scale(100),
    borderRadius: scale(50),
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(30),
    elevation: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  iconInner: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: fontScale(24),
    fontFamily: 'BalooBhai2-Bold',
    color: colors.primary,
    marginBottom: scale(10),
  },
  subtitle: {
    fontSize: fontScale(14),
    fontFamily: 'BalooBhai2-Regular',
    color: colors.textSecondary,
    marginBottom: scale(40),
    paddingHorizontal: scale(40),
    lineHeight: fontScale(20),
  },
  buttonContainer: {
    width: scale(200),
  },
  refreshButton: {
    borderRadius: scale(25),
    paddingVertical: scale(12),
  },
  buttonIcon: {
    marginRight: scale(8),
  },
  loadingDots: {
    flexDirection: 'row',
    marginTop: scale(20),
    gap: scale(8),
  },
  dot: {
    width: scale(12),
    height: scale(12),
    borderRadius: scale(6),
    backgroundColor: colors.primary,
  },
  waveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: scale(120),
    overflow: 'hidden',
  },
  wave: {
    position: 'absolute',
    bottom: 0,
    left: -scale(50),
    right: -scale(50),
    height: scale(150),
    backgroundColor: `${colors.primary}08`,
    borderTopLeftRadius: scale(200),
    borderTopRightRadius: scale(200),
  },
});

export default RefreshScreen;

