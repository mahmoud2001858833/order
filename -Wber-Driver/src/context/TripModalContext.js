import React, { createContext, useContext, useState } from 'react';

const TripModalContext = createContext();

export const TripModalProvider = ({ children }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [tripData, setTripData] = useState(null);

  const showTripModal = (tripInfo) => {
    setTripData(tripInfo);
    setIsModalVisible(true);
  };

  const hideTripModal = () => {
    setIsModalVisible(false);
    setTripData(null);
  };

  const value = {
    isModalVisible,
    tripData,
    showTripModal,
    hideTripModal,
  };

  return (
    <TripModalContext.Provider value={value}>
      {children}
    </TripModalContext.Provider>
  );
};

export const useTripModal = () => {
  const context = useContext(TripModalContext);
  if (!context) {
    throw new Error('useTripModal must be used within a TripModalProvider');
  }
  return context;
};
