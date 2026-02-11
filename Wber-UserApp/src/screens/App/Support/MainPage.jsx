import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  I18nManager,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  Loading,
  MainContainer,
  CustomHeader,
  CustomText,
  CustomButton,
  CustomTextInput,
} from '../../../components';
import {colors} from '../../../assets/style/colors';
import {screenHeight} from '../../../assets/style/ScreenSize';
import {useAppTranslation} from '../../../context';
import {useNavigation} from '@react-navigation/native';
import {
  CreateSupportTicket,
  GetCatigories,
  GetSupportTickets,
} from '../../../hook/api';

const CreateNewTicketModal = ({
  visible,
  onClose,
  onSubmit,
  selectedCategory,
  setSelectedCategory,
  selectedPriority,
  setSelectedPriority,
  ticketTitle,
  setTicketTitle,
  ticketDescription,
  setTicketDescription,
  categories,
  t,
}) => {
  const priorities = [
    {
      id: 'high',
      name_en: 'High',
      name_ar: 'عالي',
      color: colors.priorityHigh,
      textColor: colors.white,
    },
    {
      id: 'medium',
      name_en: 'Medium',
      name_ar: 'متوسط',
      color: colors.priorityMedium,
      textColor: colors.white,
    },
    {
      id: 'low',
      name_en: 'Low',
      name_ar: 'منخفض',
      color: colors.priorityLow,
      textColor: colors.white,
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <CustomText variant="h2" style={styles.modalTitle}>
              {t('support.supportTickets.createNewTicket')}
            </CustomText>
            <View style={styles.modalDivider} />
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.section}>
              <CustomText variant="body" style={styles.sectionLabel}>
                {t('support.supportTickets.category')}
              </CustomText>
              <View style={styles.optionsContainer}>
                {categories.map(category => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.optionButton,
                      selectedCategory === category.id &&
                        styles.selectedOptionButton,
                    ]}
                    onPress={() => setSelectedCategory(category.id)}>
                    <View
                      style={[
                        styles.optionDot,
                        {backgroundColor: category.color},
                      ]}
                    />
                    <CustomText
                      variant="caption"
                      style={[
                        styles.optionText,
                        selectedCategory === category.id &&
                          styles.selectedOptionText,
                      ]}>
                      {I18nManager.isRTL ? category.name_ar : category.name}
                    </CustomText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Title Section */}
            <View style={styles.section}>
              <CustomText variant="body" style={styles.sectionLabel}>
                {t('support.supportTickets.title')}
              </CustomText>
              <CustomTextInput
                style={styles.textInput}
                value={ticketTitle}
                onChangeText={setTicketTitle}
                placeholder={t('support.supportTickets.enterTitle')}
              />
            </View>

            {/* Description Section */}
            <View style={styles.section}>
              <CustomText variant="body" style={styles.sectionLabel}>
                {t('support.supportTickets.description')}
              </CustomText>
              <CustomTextInput
                style={[styles.textInput, styles.textArea]}
                value={ticketDescription}
                onChangeText={setTicketDescription}
                placeholder={t('support.supportTickets.enterDescription')}
                multiline
                numberOfLines={4}
              />
            </View>

            {/* Priority Section */}
            <View style={styles.section}>
              <CustomText variant="body" style={styles.sectionLabel}>
                {t('support.supportTickets.priority')}
              </CustomText>
              <View style={styles.optionsContainer}>
                {priorities.map(priority => (
                  <TouchableOpacity
                    key={priority.id}
                    style={[
                      styles.priorityButton,
                      {backgroundColor: priority.color},
                      selectedPriority === priority.id &&
                        styles.selectedPriorityButton,
                    ]}
                    onPress={() => setSelectedPriority(priority.id)}>
                    <CustomText
                      variant="caption"
                      style={[
                        styles.priorityText,
                        {color: priority.textColor},
                        selectedPriority === priority.id &&
                          styles.selectedPriorityText,
                      ]}>
                      {I18nManager.isRTL ? priority.name_ar : priority.name_en}
                    </CustomText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Submit Button */}
          <View style={styles.modalFooter}>
            <CustomButton
              title={t('support.supportTickets.submitTicket')}
              onPress={onSubmit}
              style={styles.submitButton}
              textStyle={styles.submitButtonText}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const SupportTicketsScreen = () => {
  const {t} = useAppTranslation();
  const navigation = useNavigation();

  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState('Medium');
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [categories, setCategories] = useState([]);

  const getStatusLabel = status => {
    if (!status) {
      return '';
    }

    const normalized = status.toLowerCase().replace(/[\s_-]/g, '');
    const statusKeyMap = {
      open: 'open',
      closed: 'closed',
      pending: 'pending',
      resolved: 'resolved',
      inprogress: 'inProgress',
    };

    const translationKeySegment =
      statusKeyMap[normalized] !== undefined
        ? statusKeyMap[normalized]
        : normalized;

    const translationKey = `support.supportTickets.${translationKeySegment}`;
    const translated = t(translationKey);

    return translated === translationKey ? status : translated;
  };

  const getTickets = async () => {
    try {
      setLoading(true);
      const response = await GetSupportTickets();
      setTickets(response.data.data);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const getCategories = async () => {
    try {
      const response = await GetCatigories();
      setCategories(response.data);
      setSelectedCategory(response.data[0]?.name);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    }
  };

  useEffect(() => {
    getTickets();
    getCategories();
  }, []);

  const getPriorityColor = priority => {
    switch (priority.toLowerCase()) {
      case 'high':
        return {backgroundColor: colors.priorityHigh, color: colors.white};
      case 'medium':
        return {backgroundColor: colors.priorityMedium, color: colors.black};
      case 'low':
        return {backgroundColor: colors.priorityLow, color: colors.white};
      default:
        return {backgroundColor: colors.border, color: colors.black};
    }
  };

  const renderTicketCard = ({item}) => {
    const priorityStyle = getPriorityColor(item.priority);

    const formatDate = dateString => {
      const date = new Date(dateString);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    };

    return (
      <View style={styles.ticketCard}>
        <View style={styles.ticketHeader}>
          <CustomText variant="caption" style={styles.ticketId}>
            {item.ticket_number}
          </CustomText>
          <CustomText variant="body" style={styles.ticketStatus}>
            {getStatusLabel(item.status)}
          </CustomText>
        </View>

        <CustomText variant="h3" style={styles.ticketDescription}>
          {item.description}
        </CustomText>

        <View style={styles.ticketPriorityContainer}>
          <View
            style={[
              styles.priorityTag,
              {backgroundColor: priorityStyle.backgroundColor},
            ]}>
            <CustomText 
              variant="caption" 
              style={[styles.priorityText, {color: priorityStyle.color}]}>
              {t(`support.supportTickets.${item.priority.toLowerCase()}`)}
            </CustomText>
          </View>
        </View>

        <CustomText variant="caption" style={styles.createdDate}>
          {t('support.supportTickets.created')}: {formatDate(item.created_at)}
        </CustomText>
        {item.status !== 'resolved' && item.status !== 'closed' && (
          <>
            <View style={styles.separator} />

            <TouchableOpacity
              style={styles.viewConversationButton}
              onPress={() => handleViewConversation(item.id)}>
              <CustomText variant="body" style={styles.viewConversationText}>
                {t('support.supportTickets.viewConversation')}
              </CustomText>
              <Ionicons
                name={I18nManager.isRTL ? 'chevron-back' : 'chevron-forward'}
                size={16}
                color={colors.black}
              />
            </TouchableOpacity>
          </>
        )}
      </View>
    );
  };

  const handleNewTicket = () => {
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setTicketTitle('');
    setTicketDescription('');
    setSelectedCategory(categories[0]?.name);
    setSelectedPriority('Medium');
  };

  const handleSubmitTicket = async () => {
    try {
      setLoading(true);
      const response = await CreateSupportTicket(
        ticketTitle,
        ticketDescription,
        selectedPriority,
        selectedCategory,
      );
      setTickets([...tickets, response.data]);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
    console.log('Submitting ticket:', {
      category: selectedCategory,
      title: ticketTitle,
      description: ticketDescription,
      priority: selectedPriority,
    });
    handleCloseModal();
  };

  const handleViewConversation = ticketId => {
    console.log('View conversation for ticket:', ticketId);
    navigation.navigate('ChatSupport', {ticketId});
  };

  const onRefresh = () => {
    setRefreshing(true);
    getTickets();
    getCategories();
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color={colors.textDisabled} />
      <CustomText variant="h2" style={styles.emptyStateTitle}>
        {t('support.supportTickets.noSupportTickets')}
      </CustomText>
      <CustomText variant="body" style={styles.emptyStateSubtitle}>
        {t('support.supportTickets.youHaveNotCreatedAnySupportTicketsYet')}
      </CustomText>
      <CustomButton
        title={t('support.supportTickets.createNewTicket')}
        onPress={handleNewTicket}
        style={styles.createTicketButton}
        textStyle={styles.createTicketButtonText}
      />
    </View>
  );

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <Loading />
    </View>
  );

  return (
    <MainContainer backgroundColor={colors.white}>
      <CustomHeader
        navigation={navigation}
        title={t('support.supportTickets.supportTickets')}
        rightIcon="add"
        rightIconPress={handleNewTicket}
        backgroundColor={colors.white}
        titleColor={colors.black}
      />

      <View style={styles.content}>
        {loading ? (
          renderLoadingState()
        ) : (
          <>
            {tickets.length > 0 ? (
              <FlatList
                data={tickets}
                renderItem={renderTicketCard}
                keyExtractor={item => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContainer}
                refreshing={refreshing}
                onRefresh={onRefresh}
              />
            ) : (
              renderEmptyState()
            )}
          </>
        )}
      </View>

      {/* Create New Ticket Modal */}
      <CreateNewTicketModal
        visible={showCreateModal}
        onClose={handleCloseModal}
        onSubmit={handleSubmitTicket}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedPriority={selectedPriority}
        setSelectedPriority={setSelectedPriority}
        ticketTitle={ticketTitle}
        setTicketTitle={setTicketTitle}
        ticketDescription={ticketDescription}
        setTicketDescription={setTicketDescription}
        categories={categories}
        t={t}
      />
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingTop: screenHeight * 0.04,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listContainer: {
    paddingVertical: 16,
  },
  ticketCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    width: '95%',
    alignSelf: 'center',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  ticketId: {
    color: colors.textSecondary,
  },
  ticketStatus: {
    color: colors.black,
  },
  ticketDescription: {
    color: colors.black,
    marginBottom: 12,
  },
  ticketPriorityContainer: {
    marginBottom: 8,
  },
  priorityTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  priorityText: {
    fontWeight: '600',
  },
  createdDate: {
    color: colors.textSecondary,
    marginBottom: 12,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  viewConversationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewConversationText: {
    color: colors.black,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    color: colors.black,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  createTicketButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createTicketButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    width: '100%',
    maxHeight: '90%',
    paddingBottom: 20,
  },
  modalHeader: {
    padding: 20,
    paddingBottom: 10,
    position: 'relative',
  },
  modalTitle: {
    color: colors.white,
    textAlign: 'center',
  },
  modalDivider: {
    height: 1,
    backgroundColor: colors.white,
    marginTop: 10,
    opacity: 0.3,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 5,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    color: colors.white,
    marginBottom: 10,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.modalBackground,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 8,
    width: 100,
  },
  selectedOptionButton: {
    backgroundColor: colors.white,
  },
  optionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  optionText: {
    color: colors.white,
  },
  selectedOptionText: {
    color: colors.black,
  },
  textInput: {
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.black,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  priorityButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 5,
    marginBottom: 8,
  },
  selectedPriorityButton: {
    borderWidth: 2,
    borderColor: colors.white,
  },
  selectedPriorityText: {
    fontWeight: 'bold',
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  submitButton: {
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.black,
  },
});

export default SupportTicketsScreen;
