import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { CustomText, CustomTextInput } from './index';

const PlacesAutocomplete = ({
  placeholder,
  value,
  onChangeText,
  onPlaceSelect,
  style,
  inputStyle,
  apiKey,
  language = 'en',
  country = 'jo',
  debounceMs = 300,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef(null);
  const isMountedRef = useRef(true);

  // Clear suggestions when input is empty
  useEffect(() => {
    if (!value || value.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [value]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      // Reset state to prevent stale references
      setSuggestions([]);
      setShowSuggestions(false);
      setLoading(false);
    };
  }, []);

  // Debounced search function
  const searchPlaces = async (query) => {
    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
          query
        )}&key=${apiKey}&language=${language}&components=country:${country}&types=establishment|geocode`
      );

      const data = await response.json();

      // Check if component is still mounted before updating state
      if (!isMountedRef.current) return;

      if (data.status === 'OK') {
        const places = data.predictions.map((prediction) => ({
          id: prediction.place_id,
          description: prediction.description,
          placeId: prediction.place_id,
        }));
        setSuggestions(places);
        setShowSuggestions(true);
      } else {
        console.log('Places API Error:', data.status, data.error_message);
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.log('Places API Request Error:', error);
      if (isMountedRef.current) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  // Handle text change with debouncing
  const handleTextChange = (text) => {
    if (!isMountedRef.current) return;
    
    onChangeText(text);

    // Clear previous timeout
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set new timeout
    debounceRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        searchPlaces(text);
      }
    }, debounceMs);
  };

  // Handle place selection
  const handlePlaceSelect = async (place) => {
    if (!isMountedRef.current) return;
    
    setShowSuggestions(false);
    setSuggestions([]);
    onChangeText(place.description);

    // Get place details for coordinates
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.placeId}&key=${apiKey}&fields=geometry,name,formatted_address`
      );

      const data = await response.json();

      // Check if component is still mounted before calling callback
      if (!isMountedRef.current) return;

      if (data.status === 'OK' && data.result) {
        const placeDetails = {
          address: data.result.formatted_address || place.description,
          latitude: data.result.geometry.location.lat,
          longitude: data.result.geometry.location.lng,
          placeId: place.placeId,
        };

        onPlaceSelect(placeDetails);
      } else {
        console.log('Place Details API Error:', data.status, data.error_message);
        // Fallback: just use the description without coordinates
        onPlaceSelect({
          address: place.description,
          latitude: null,
          longitude: null,
          placeId: place.placeId,
        });
      }
    } catch (error) {
      console.log('Place Details Request Error:', error);
      // Fallback: just use the description without coordinates
      if (isMountedRef.current) {
        onPlaceSelect({
          address: place.description,
          latitude: null,
          longitude: null,
          placeId: place.placeId,
        });
      }
    }
  };

  // Render suggestion item
  const renderSuggestion = ({ item }) => (
    <TouchableOpacity
      style={styles.suggestionItem}
      onPress={() => handlePlaceSelect(item)}
      activeOpacity={0.7}
    >
      <View style={styles.suggestionIcon}>
        <CustomText size={16}>📍</CustomText>
      </View>
      <CustomText style={styles.suggestionText} numberOfLines={2}>
        {item.description}
      </CustomText>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, style]}>
      <View style={styles.inputContainer}>
        <CustomTextInput
          placeholder={placeholder}
          value={value}
          onChangeText={handleTextChange}
          style={[styles.input, inputStyle]}
          onFocus={() => {
            if (isMountedRef.current && suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          onBlur={() => {
            // Delay hiding suggestions to allow for selection
            setTimeout(() => {
              if (isMountedRef.current) {
                setShowSuggestions(false);
              }
            }, 200);
          }}
        />
        {loading && isMountedRef.current && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#FF6B35" />
          </View>
        )}
      </View>

      {showSuggestions && suggestions.length > 0 && isMountedRef.current && (
        <View style={styles.suggestionsContainer}>
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.id}
            renderItem={renderSuggestion}
            style={styles.suggestionsList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 1000,
  },
  inputContainer: {
    position: 'relative',
  },
  input: {
    marginBottom: 0,
  },
  loadingContainer: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginTop: 5,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    maxHeight: 200,
    zIndex: 1001,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  suggestionIcon: {
    marginRight: 12,
    width: 20,
    alignItems: 'center',
  },
  suggestionText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'BalooBhai2-Regular',
    color: '#333',
    lineHeight: 18,
  },
});

export default PlacesAutocomplete;
