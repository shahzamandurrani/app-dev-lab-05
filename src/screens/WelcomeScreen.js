import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { IMAGES } from '../assets';
import { COLORS, FONTS, FONT_WEIGHTS, FONT_SIZES, SPACING } from '../theme';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';

export default function WelcomeScreen({ navigation }) {
  // 1. Five Animated.Values held in a useRef
  const chairX = useRef(new Animated.Value(-220)).current;
  const plantScale = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsY = useRef(new Animated.Value(24)).current;

  // 2. One Animated.sequence started from a useEffect that runs once
  useEffect(() => {
    Animated.sequence([
      // Chair: timing on translateX
      Animated.timing(chairX, {
        toValue: 0,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // Plant: spring on scale
      Animated.spring(plantScale, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      // Headline and subtitle: timing on opacity
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      // Button row: parallel of opacity and translateY
      Animated.parallel([
        Animated.timing(buttonsOpacity, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(buttonsY, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [buttonsOpacity, buttonsY, chairX, plantScale, textOpacity]);

  return (
    <ImageBackground 
      source={IMAGES.bg} 
      style={{ flex: 1 }} 
      resizeMode="cover" 
      testID="welcome-screen"
    >
      <View style={styles.screen}>
        
        {/* Cover slices as Animated.Image inside a wrapper to maintain aspect ratio */}
        <View style={styles.coverWrapper}>
          <Animated.Image 
            source={IMAGES.welcomeChair} 
            style={[styles.chairCover, { transform: [{ translateX: chairX }] }]} 
            resizeMode="contain"
            testID="welcome-cover-chair" 
          />
          <Animated.Image 
            source={IMAGES.welcomePlant} 
            style={[styles.plantCover, { transform: [{ scale: plantScale }] }]} 
            resizeMode="contain"
            testID="welcome-cover-plant" 
          />
        </View>

        {/* Text inside an Animated.View */}
        <Animated.View style={{ opacity: textOpacity }}>
          <Text style={styles.headline}>
            Discover Your{'\n'}Dream Job here
          </Text>

          <Text style={styles.subtitle}>
            Explore all the existing job roles based on your interest and study major
          </Text>
        </Animated.View>

        {/* Buttons inside an Animated.View */}
        <Animated.View style={[{ opacity: buttonsOpacity, transform: [{ translateY: buttonsY }] }]}>
          <View style={styles.buttonRow}>
            <PrimaryButton 
              title="Login" 
              testID="welcome-login" 
              onPress={() => navigation.navigate('Login')} 
              style={styles.button}
            />
            <SecondaryButton 
              title="Register" 
              testID="welcome-register" 
              onPress={() => navigation.navigate('SignUp')} 
              style={styles.button}
            />
          </View>
        </Animated.View>
        
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.gutter, 
  },
  coverWrapper: {
    width: '100%',
    aspectRatio: 385 / 422,
    // flexDirection: 'row',
    // alignItems: 'flex-end', 
  },
  chairCover:{
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '75%',
    height: '100%'
  },
  plantCover:{
    position: 'absolute',
    right: 0,
    bottom: 70,
    width: '35%',
    height: '45%'
  },
  headline: {
    marginTop: SPACING.section,
    textAlign: 'center',
    color: COLORS.primary, 
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.semiBold,
    fontSize: FONT_SIZES.headline,
  },
  subtitle: {
    marginTop: SPACING.small,
    textAlign: 'center',
    color: COLORS.text, 
    fontFamily: FONTS.primary,
    fontWeight: FONT_WEIGHTS.semiBold,
    fontSize: FONT_SIZES.small,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: SPACING.section * 2,
    gap: SPACING.small,
  },
  button: {
    flex: 1,
  }
});