/**
 * WelcomeCarouselScreen — 3-slide onboarding intro
 * Source: docs/frontend.md §7.3, pages.md A2.1
 */

import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme, meshGradient } from '../theme';
import { typography } from '../theme/typography';
import { onboardingSlides } from '../data/mockData';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WelcomeCarouselScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

export function WelcomeCarouselScreen({ navigation }: WelcomeCarouselScreenProps) {
  const { colors } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
  ).current;

  const handleNext = () => {
    if (currentIndex < onboardingSlides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      navigation.navigate('ConnectHealthPlatform');
    }
  };

  const handleSkip = () => {
    navigation.navigate('ConnectHealthPlatform');
  };

  return (
    <View style={styles.flex}>
      <LinearGradient
        colors={[...meshGradient].map(c => c + '30')}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.flex}>
        <FlatList
          ref={flatListRef}
          data={onboardingSlides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
          keyExtractor={(_, index) => index.toString()}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
              <Text style={styles.icon}>{item.icon}</Text>
              <Text style={[styles.title, { color: colors.inkPrimary }]}>
                {item.title}
              </Text>
              <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
                {item.subtitle}
              </Text>
            </View>
          )}
        />

        {/* Page dots */}
        <View style={styles.dotsRow}>
          {onboardingSlides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    index === currentIndex
                      ? colors.inkPrimary
                      : colors.border,
                },
              ]}
            />
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable onPress={handleSkip}>
            <Text style={[styles.skip, { color: colors.inkSecondary }]}>
              Skip
            </Text>
          </Pressable>
          <PrimaryButton
            title={currentIndex === onboardingSlides.length - 1 ? 'Get Started' : 'Next →'}
            onPress={handleNext}
            style={styles.nextButton}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  icon: {
    fontSize: 72,
    marginBottom: 32,
  },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  skip: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  nextButton: {
    paddingHorizontal: 32,
  },
});
