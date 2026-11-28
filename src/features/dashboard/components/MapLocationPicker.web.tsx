import React from 'react';
import LocationSearchModal from './LocationSearchModal';
import type { MapLocationPickerProps } from './MapLocationPicker';

// MapLibre has no web build, so on the web the location is picked from the city list instead.
export default function MapLocationPicker({ isOpen, onClose, onSelectLocation, initialLocation }: MapLocationPickerProps) {
  return (
    <LocationSearchModal
      isOpen={isOpen}
      onClose={onClose}
      currentLocation={initialLocation?.city ? { city: initialLocation.city, country: initialLocation.country ?? '' } : undefined}
      onSelectLocation={({ city, country, coords }) => {
        if (!coords) return;
        onSelectLocation({ city, country, latitude: parseFloat(coords.lat), longitude: parseFloat(coords.lng) });
      }}
    />
  );
}
