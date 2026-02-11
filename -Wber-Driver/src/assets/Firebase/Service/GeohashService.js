// services/GeohashService.js

export default class GeohashService {
    constructor() {
      this.base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
    }
  
    encode(latitude, longitude, precision = 9) {
      let latRange = [-90.0, 90.0];
      let lngRange = [-180.0, 180.0];
      let geohash = '';
      let isEvenBit = true;
      let bit = 0;
      let ch = 0;
  
      while (geohash.length < precision) {
        if (isEvenBit) {
          const mid = (lngRange[0] + lngRange[1]) / 2;
          if (longitude > mid) {
            ch |= 1 << (4 - bit);
            lngRange[0] = mid;
          } else {
            lngRange[1] = mid;
          }
        } else {
          const mid = (latRange[0] + latRange[1]) / 2;
          if (latitude > mid) {
            ch |= 1 << (4 - bit);
            latRange[0] = mid;
          } else {
            latRange[1] = mid;
          }
        }
  
        isEvenBit = !isEvenBit;
  
        if (++bit === 5) {
          geohash += this.base32[ch];
          bit = 0;
          ch = 0;
        }
      }
  
      return geohash;
    }
  
    decode(geohash) {
      if (!geohash || geohash.length === 0) {
        throw new Error('Geohash cannot be empty');
      }
  
      let isEvenBit = true;
      let latRange = [-90.0, 90.0];
      let lngRange = [-180.0, 180.0];
  
      for (let i = 0; i < geohash.length; i++) {
        const char = geohash[i];
        const index = this.base32.indexOf(char);
  
        if (index === -1) {
          throw new Error(`Invalid geohash character: ${char}`);
        }
  
        for (let j = 0; j < 5; j++) {
          const mask = 1 << (4 - j);
          const isSet = (index & mask) !== 0;
  
          if (isEvenBit) {
            const mid = (lngRange[0] + lngRange[1]) / 2;
            if (isSet) {
              lngRange[0] = mid;
            } else {
              lngRange[1] = mid;
            }
          } else {
            const mid = (latRange[0] + latRange[1]) / 2;
            if (isSet) {
              latRange[0] = mid;
            } else {
              latRange[1] = mid;
            }
          }
  
          isEvenBit = !isEvenBit;
        }
      }
  
      const latitude = (latRange[0] + latRange[1]) / 2;
      const longitude = (lngRange[0] + lngRange[1]) / 2;
  
      return {
        latitude,
        longitude,
        bounds: {
          lat: latRange,
          lng: lngRange,
        },
      };
    }
  }
  