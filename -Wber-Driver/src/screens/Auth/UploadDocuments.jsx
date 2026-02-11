/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  PermissionsAndroid,
  Modal,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';

import {
  CustomButton,
  CustomText,
  MainContainer,
  CustomTextInput,
} from '../../components';
import { Cartypes, SignupStep2 } from '../../hook/api';
import { storeJsonData } from '../../assets/Storage/storage';
import { useAppTranslation } from '../../context/useTranslation';
import { CommonActions } from '@react-navigation/native';
import { colors } from '../../assets/style/colors';

export const UploadDocuments = ({ navigation }) => {
  const { t } = useAppTranslation();

  const getDocumentsList = () => [
    {
      id: 1,
      name: t('auth.uploadDocuments.profilePicture'),
      apiField: 'avatar',
      icon: 'person-circle',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 2,
      name: t('auth.uploadDocuments.identityCardFront'),
      apiField: 'id_card_front',
      icon: 'id-card',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 3,
      name: t('auth.uploadDocuments.identityCardBack'),
      apiField: 'id_card_back',
      icon: 'id-card',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 4,
      name: t('auth.uploadDocuments.vehicleLicenseFront'),
      apiField: 'vehicle_license_front',
      icon: 'file-document',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 5,
      name: t('auth.uploadDocuments.vehicleLicenseBack'),
      apiField: 'vehicle_license_back',
      icon: 'file-document',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 6,
      name: t('auth.uploadDocuments.driversLicenseFront'),
      apiField: 'license_front',
      icon: 'credit-card',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 7,
      name: t('auth.uploadDocuments.driversLicenseBack'),
      apiField: 'license_back',
      icon: 'credit-card',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 8,
      name: t('auth.uploadDocuments.driversNonConviction'),
      apiField: 'non_conviction_certificate',
      icon: 'file-document',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 9,
      name: t('auth.uploadDocuments.interiorFrontSeats'),
      apiField: 'interior_front_seats',
      icon: 'car-sport-outline',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 10,
      name: t('auth.uploadDocuments.interiorBackSeats'),
      apiField: 'interior_back_seats',
      icon: 'car-sport-outline',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 11,
      name: t('auth.uploadDocuments.exteriorFrontSide'),
      apiField: 'exterior_front_side',
      icon: 'car',
      uploaded: false,
      required: true,
      imageUri: null,
    },
    {
      id: 12,
      name: t('auth.uploadDocuments.exteriorBackSide'),
      apiField: 'exterior_back_side',
      icon: 'car',
      uploaded: false,
      required: true,
      imageUri: null,
    },
  ];

  const [documents, setDocuments] = useState(getDocumentsList());

  const [color, setColor] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [model, setModel] = useState('');

  const [showVehicleTypeModal, setShowVehicleTypeModal] = useState(false);
  const [cartypes, setCartypes] = useState([]);

  const [selectedVehicleType, setSelectedVehicleType] = useState(null);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const Getcartypes = async () => {
      try {
        const response = await Cartypes();
        setCartypes(response);
      } catch (error) {
        console.log('error', error);
      }
    };
    Getcartypes();
  }, []);

  // Permission handling functions
  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: t('auth.uploadDocuments.cameraPermission'),
            message: t('auth.uploadDocuments.cameraPermissionMessage'),
            buttonNeutral: t('auth.uploadDocuments.askMeLater'),
            buttonNegative: t('auth.uploadDocuments.cancel'),
            buttonPositive: t('auth.uploadDocuments.ok'),
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('Camera permission error:', err);
        return false;
      }
    }
    return true; // iOS handles permissions automatically
  };

  const handleUploadDocument = documentId => {
    Alert.alert(t('auth.uploadDocuments.uploadDocument'), t('auth.uploadDocuments.chooseDocumentSource'), [
      { text: t('auth.uploadDocuments.cancel'), style: 'cancel' },
      {
        text: t('auth.uploadDocuments.camera'),
        onPress: () => handleDocumentSelect(documentId, 'camera'),
      },
      {
        text: t('auth.uploadDocuments.gallery'),
        onPress: () => handleDocumentSelect(documentId, 'gallery'),
      },
    ]);
  };

  const handleDocumentSelect = async (documentId, source) => {
    console.log('handleDocumentSelect called with:', { documentId, source });

    // Only check camera permission, gallery permission is handled automatically by image picker
    if (source === 'camera') {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        Alert.alert(
          t('auth.uploadDocuments.permissionDenied'),
          t('auth.uploadDocuments.cameraPermissionRequired'),
        );
        return;
      }
    }

    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 2000,
      maxHeight: 2000,
      includeBase64: false,
    };

    console.log('Image picker options:', options);
    const launchPicker =
      source === 'camera' ? launchCamera : launchImageLibrary;
    console.log(
      'Using picker:',
      source === 'camera' ? 'launchCamera' : 'launchImageLibrary',
    );

    launchPicker(options, response => {
      console.log('Image picker response:', response);

      if (response.didCancel) {
        console.log('User cancelled image picker');
        return;
      }

      if (response.errorMessage) {
        console.log('Image picker error:', response.errorMessage);
        Alert.alert(t('auth.uploadDocuments.error'), `${t('auth.uploadDocuments.imagePickerError')}: ${response.errorMessage}`);
        return;
      }

      if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        console.log('Selected asset:', asset);
        const docName = documents.find(d => d.id === documentId)?.name;

        setDocuments(
          documents.map(doc =>
            doc.id === documentId
              ? {
                  ...doc,
                  uploaded: true,
                  imageUri: asset.uri,
                  fileName: asset.fileName || `${docName}_${Date.now()}.jpg`,
                  fileSize: asset.fileSize,
                  fileType: asset.type,
                }
              : doc,
          ),
        );
      } else {
        console.log('No assets in response');
        Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.noImageSelected'));
      }
    });
  };

  const handleRemoveDocument = documentId => {
    Alert.alert(
      t('auth.uploadDocuments.removeDocument'),
      t('auth.uploadDocuments.removeDocumentConfirm'),
      [
        { text: t('auth.uploadDocuments.cancel'), style: 'cancel' },
        {
          text: t('auth.uploadDocuments.remove'),
          style: 'destructive',
          onPress: () => {
            setDocuments(
              documents.map(doc =>
                doc.id === documentId
                  ? {
                      ...doc,
                      uploaded: false,
                      imageUri: null,
                      fileName: null,
                      fileSize: null,
                      fileType: null,
                    }
                  : doc,
              ),
            );
          },
        },
      ],
    );
  };

  const allDocumentsUploaded = documents.every(doc => doc.uploaded);

  const handleVerify = async () => {
    if (!allDocumentsUploaded) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.uploadAllDocuments'));
      return;
    }

    if (!termsAccepted) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.acceptTerms'));
      return;
    }

    if (!selectedVehicleType) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.pleaseSelectVehicleType'));
      return;
    }

    if (!color.trim()) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.pleaseEnterVehicleColor'));
      return;
    }

    if (!licensePlate.trim()) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.pleaseEnterLicensePlate'));
      return;
    }

    if (!model.trim()) {
      Alert.alert(t('auth.uploadDocuments.error'), t('auth.uploadDocuments.pleaseEnterVehicleModel'));
      return;
    }

    setIsVerifying(true);

    try {
      const driverProfile = {};
      let avatar = null;

      documents.forEach(doc => {
        const imageData = {
          uri: doc.imageUri,
          fileName: doc.fileName,
          type: doc.fileType,
        };

        if (doc.apiField === 'avatar') {
          avatar = imageData;
        } else {
          driverProfile[doc.apiField] = imageData;
        }
      });

      const vehicle = {
        vehicle_type_id: selectedVehicleType.id,
        color: color.trim(),
        license_plate: licensePlate.trim(),
        model: model.trim(),
      };

      console.log('Submitting documents:', {
        driver_profile: driverProfile,
        avatar,
        vehicle,
      });

      const response = await SignupStep2({
        driver_profile: driverProfile,
        avatar,
        vehicle,
      });

      console.log('Upload Success:', response);

      setIsVerifying(false);
      await storeJsonData('is_Auth', true);
      await storeJsonData('profile', response.user);
      Alert.alert(t('auth.worning'), t('auth.startMessage'));
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{name: 'PendingApproval'}],
        }),
      );
    } catch (error) {
      console.log('Upload Error:', error);
      setIsVerifying(false);
      Alert.alert(
        t('auth.uploadDocuments.error'),
        error?.message || t('auth.uploadDocuments.failedToUpload'),
      );
    }
  };

  const renderIcon = iconType => {
    switch (iconType) {
      case 'person-circle':
        return <Icon name="person-circle" size={28} color={colors.white} />;
      case 'id-card':
        return (
          <MaterialCommunityIcons name="id-card" size={28} color={colors.white} />
        );
      case 'file-document':
        return (
          <MaterialCommunityIcons
            name="file-document"
            size={28}
            color={colors.white}
          />
        );
      case 'credit-card':
        return (
          <MaterialCommunityIcons
            name="credit-card"
            size={28}
            color={colors.white}
          />
        );
      case 'car-sport':
        return (
          <MaterialCommunityIcons name="car-sport" size={28} color={colors.white} />
        );
      case 'car':
        return <MaterialCommunityIcons name="car" size={28} color={colors.white} />;
      default:
        return (
          <MaterialCommunityIcons name="image" size={28} color={colors.white} />
        );
    }
  };

  const DocumentItem = ({ document }) => (
    <View style={styles.documentItem}>
      <View style={styles.documentLeft}>
        <View style={[styles.documentIcon, { backgroundColor: colors.secondary }]}>
          {renderIcon(document.icon)}
        </View>
        <View style={styles.documentInfo}>
          <CustomText style={styles.documentName}>{document.name}</CustomText>
          {document.uploaded && (
            <CustomText style={styles.uploadedText}>{t('auth.uploadDocuments.uploaded')}</CustomText>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.uploadButton,
          document.uploaded && styles.uploadButtonActive,
        ]}
        onPress={() =>
          document.uploaded
            ? handleRemoveDocument(document.id)
            : handleUploadDocument(document.id)
        }
        activeOpacity={0.7}
      >
        <Icon
          name={document.uploaded ? 'checkmark' : 'add'}
          size={24}
          color={colors.white}
        />
      </TouchableOpacity>
    </View>
  );

  return (
    <MainContainer backgroundColor="#ffffff">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerSection}>
          <CustomText variant="h2" style={styles.title}>
            {t('auth.uploadDocuments.title')}
          </CustomText>
        </View>

        <View style={styles.vehicleInfoCard}>
          <CustomText variant="h3" style={styles.sectionTitle}>
            {t('auth.uploadDocuments.vehicleInformation')}
          </CustomText>

          <TouchableOpacity
            style={styles.vehicleTypeSelector}
            onPress={() => setShowVehicleTypeModal(true)}
            activeOpacity={0.7}
          >
            <CustomText style={styles.vehicleTypeLabel}>
              {t('auth.uploadDocuments.vehicleType')} {selectedVehicleType ? t('auth.uploadDocuments.selected') : t('auth.uploadDocuments.required')}
            </CustomText>
            <CustomText style={styles.vehicleTypeValue}>
              {selectedVehicleType ? selectedVehicleType.name : t('auth.uploadDocuments.selectType')}
            </CustomText>
            <Icon name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>

          <CustomTextInput
            placeholder={t('auth.uploadDocuments.vehicleColor')}
            value={color}
            onChangeText={setColor}
            style={styles.vehicleInput}
          />

          <CustomTextInput
            placeholder={t('auth.uploadDocuments.licensePlateNumber')}
            value={licensePlate}
            onChangeText={setLicensePlate}
            style={styles.vehicleInput}
          />

          <CustomTextInput
            placeholder={t('auth.uploadDocuments.vehicleModel')}
            value={model}
            onChangeText={setModel}
            style={styles.vehicleInput}
          />
        </View>

        <View style={styles.documentsCard}>
          {documents.map(document => (
            <DocumentItem key={document.id} document={document} />
          ))}

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.termsRow}
            onPress={() => setTermsAccepted(!termsAccepted)}
            activeOpacity={0.7}
          >
            <View
              style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}
            >
              {termsAccepted && (
                <Icon name="checkmark" size={16} color={colors.white} />
              )}
            </View>
            <CustomText style={styles.termsText}>
              {t('auth.uploadDocuments.approveReceipt')}
            </CustomText>
          </TouchableOpacity>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${
                    (documents.filter(d => d.uploaded).length /
                      documents.length) *
                    100
                  }%`,
                },
              ]}
            />
          </View>
          <CustomText style={styles.progressText}>
            {documents.filter(d => d.uploaded).length} {t('auth.uploadDocuments.of')} {documents.length}{' '}
            {t('auth.uploadDocuments.documentsUploaded')}
          </CustomText>
        </View>

        <View style={styles.infoBox}>
          <Icon name="information-circle" size={20} color={colors.white} />
          <CustomText style={styles.infoText}>
            {t('auth.uploadDocuments.documentTips')}
          </CustomText>
        </View>

        <CustomButton
          title={isVerifying ? t('auth.uploadDocuments.verifying') : t('auth.uploadDocuments.verify')}
          onPress={handleVerify}
          loading={isVerifying}
          disabled={
            isVerifying ||
            !allDocumentsUploaded ||
            !termsAccepted ||
            !selectedVehicleType ||
            !color ||
            !licensePlate ||
            !model
          }
          style={[
            styles.verifyButton,
            (!allDocumentsUploaded ||
              !termsAccepted ||
              !selectedVehicleType ||
              !color ||
              !licensePlate ||
              !model) &&
              styles.verifyButtonDisabled,
          ]}
          textStyle={styles.verifyButtonText}
        />
      </ScrollView>

      {/* Vehicle Type Modal */}
      <Modal
        visible={showVehicleTypeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowVehicleTypeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <CustomText variant="h3" style={styles.modalTitle}>
                {t('auth.uploadDocuments.selectVehicleType')}
              </CustomText>
              <TouchableOpacity
                onPress={() => setShowVehicleTypeModal(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={cartypes}
              keyExtractor={item => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.vehicleTypeItem}
                  onPress={() => {
                    setSelectedVehicleType(item);
                    setShowVehicleTypeModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <CustomText style={styles.vehicleTypeItemText}>
                    {item.name}
                  </CustomText>
                  {selectedVehicleType?.id === item.id && (
                    <Icon name="checkmark" size={24} color="#E91E63" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
    marginTop: 20,
  },
  headerSection: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
  },
  documentsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  documentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  documentIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  uploadedText: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '500',
  },
  uploadButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButtonActive: {
    backgroundColor: colors.secondary,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  termsText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  progressSection: {
    marginBottom: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.primary}20`,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    gap: 10,
  },
  infoText: {
    fontSize: 12,
    color: colors.primary,
    flex: 1,
    lineHeight: 16,
  },
  verifyButton: {
    backgroundColor: colors.secondary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  verifyButtonDisabled: {
    backgroundColor: colors.lightGray,
    opacity: 0.6,
  },
  verifyButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  vehicleInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  vehicleTypeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 30,
    paddingHorizontal: 15,
    marginBottom: 15,
    minHeight: 55,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  vehicleTypeLabel: {
    position: 'absolute',
    top: -8,
    left: 20,
    backgroundColor: '#FFF',
    paddingHorizontal: 5,
    fontSize: 12,
    color: '#999',
  },
  vehicleTypeValue: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'BalooBhai2-Regular',
    color: '#333',
    paddingHorizontal: 0,
  },
  vehicleInput: {
    marginBottom: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  closeButton: {
    padding: 5,
  },
  vehicleTypeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  vehicleTypeItemText: {
    fontSize: 16,
    color: '#333',
    fontFamily: 'BalooBhai2-Regular',
  },
});
