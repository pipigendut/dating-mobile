import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform, Alert, ScrollView } from 'react-native';
import * as Location from 'expo-location';
import { MapPin, Navigation, Check } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

interface StepLocationProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
  isSubmitting?: boolean;
}

export default function StepLocation({ userData, onNext, isSubmitting }: StepLocationProps) {
  const { colors } = useTheme();
  const [city, setCity] = useState(userData.locationCity || '');
  const [country, setCountry] = useState(userData.locationCountry || '');
  const [latitude, setLatitude] = useState<number | undefined>(userData.latitude);
  const [longitude, setLongitude] = useState<number | undefined>(userData.longitude);
  const [loading, setLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  const handleGetCurrentLocation = async () => {
    setLoading(true);
    setErrorStatus(null);
    try {
      let { status: permissionStatus } = await Location.requestForegroundPermissionsAsync();
      if (permissionStatus !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'We need your permission to find nearby matches. Please enable location in your device settings.',
          [{ text: 'Open Settings', onPress: () => Platform.OS === 'ios' ? Location.requestForegroundPermissionsAsync() : {} }, { text: 'OK' }]
        );
        setLoading(false);
        return;
      }

      // Check if location services are enabled
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        Alert.alert(
          'Location Services Disabled',
          'Please turn on your device\'s Location Services (GPS) to find your current city.',
          [{ text: 'OK' }]
        );
        setLoading(false);
        return;
      }

      let location;
      try {
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      } catch (locError: any) {
        console.error('Core Location Error:', locError);
        // Specifically handle Code 2 / kCLErrorLocationUnknown
        if (locError.code === 2 || locError.message?.includes('unavailable')) {
          Alert.alert(
            'Location Unavailable',
            'We couldn\'t determine your precise location. This can happen if:\n\n' +
            '• You are indoors or have a weak signal\n' +
            '• GPS is still warming up\n' +
            '• If using a simulator, location is set to "None"\n\n' +
            'Please try moving near a window or check your toggle, then try again.',
            [{ text: 'Try Again', onPress: handleGetCurrentLocation }, { text: 'Cancel' }]
          );
        } else {
          Alert.alert('Location Error', 'Something went wrong while fetching your location. Please try once more.');
        }
        setLoading(false);
        setErrorStatus('Detection failed. Please try again.');
        return;
      }

      let cityFound = '';
      let countryFound = '';

      const tryNativeGeocode = async () => {
        try {
          if (Platform.OS === 'web') return null;
          let results = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
          return results && results.length > 0 ? results[0] : null;
        } catch {
          return null;
        }
      };

      const tryFallbackGeocode = async () => {
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${location.coords.latitude}&longitude=${location.coords.longitude}&localityLanguage=en`
          );
          const data = await response.json();
          if (data) {
            return {
              city: data.city || data.locality || data.principalSubdivision || '',
              country: data.countryName || ''
            };
          }
        } catch (e) {
          console.error('Fallback geocoding failed:', e);
        }
        return null;
      };

      let place = await tryNativeGeocode();
      if (place) {
        cityFound = place.city || place.subregion || place.district || '';
        countryFound = place.country || '';
      }

      if (!cityFound || !countryFound) {
        const fallbackPlace = await tryFallbackGeocode();
        if (fallbackPlace) {
          cityFound = fallbackPlace.city;
          countryFound = fallbackPlace.country;
        }
      }

      if (cityFound || countryFound) {
        setCity(cityFound);
        setCountry(countryFound);
        setLatitude(location.coords.latitude);
        setLongitude(location.coords.longitude);
        setErrorStatus(null);
      } else {
        Alert.alert(
          'Location Found, Address Not Found',
          'We found your coordinates but couldn\'t name the city. Please check your internet connection and try again.'
        );
        setErrorStatus('Could not resolve address.');
      }
    } catch (error) {
      console.error(error);
      setErrorStatus('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (city && country) {
      onNext({ locationCity: city, locationCountry: country, latitude, longitude });
    }
  };

  const place = `${city}${city && country ? ', ' : ''}${country}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          Icon={MapPin}
          title="Enable Location"
          subtitle="We'll use your current location to find matches nearby"
        />

        <View style={styles.actions}>
          <Button
            title={loading ? "Getting location..." : "Allow Location"}
            variant="secondary"
            onPress={handleGetCurrentLocation}
            loading={loading}
            icon={!loading && <Navigation size={18} color={colors.primaryText} strokeWidth={2.2} style={styles.buttonIcon} />}
          />

          {!!(city || country) && !loading && (
            // The success token is a hex color in both themes, so an alpha suffix is safe.
            <View style={[styles.detected, { backgroundColor: `${colors.success}1F`, borderColor: `${colors.success}59` }]}>
              <Check size={18} color={colors.success} strokeWidth={2.8} />
              <Text style={[styles.detectedText, { color: colors.text }]}>
                Detected: <Text style={{ color: colors.success }}>{place}</Text>
              </Text>
            </View>
          )}

          {!!errorStatus && (
            <Text style={[styles.errorText, { color: colors.error }]} accessibilityLiveRegion="polite">{errorStatus}</Text>
          )}
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MapPin size={18} color={colors.textSecondary} style={styles.infoIcon} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Your location will be used to show you people nearby. You can change this anytime in settings.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={isSubmitting ? "Completing Setup..." : "Complete Setup"}
          onPress={handleSubmit}
          disabled={!city || !country || loading || isSubmitting}
          loading={isSubmitting}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 18,
    paddingBottom: 24,
    gap: 22,
  },
  actions: {
    gap: 12,
  },
  buttonIcon: {
    marginRight: 8,
  },
  detected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  detectedText: {
    ...font('bold', 14),
    flex: 1,
  },
  errorText: {
    ...font('semibold', 14),
    textAlign: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  infoIcon: {
    marginTop: 1,
  },
  infoText: {
    ...font('regular', 13, 19),
    flex: 1,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
