/* eslint-disable react-hooks/exhaustive-deps */
import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  I18nManager,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  MainContainer,
  CustomText,
  CustomTextInput
} from '../../../components';
import {colors} from '../../../assets/style/colors';
import {useNavigation} from '@react-navigation/native';
import {
  scale,
  screenHeight,
} from '../../../assets/style/ScreenSize';
import {GetMessages, sendMessage} from '../../../hook/api';
import {getStoreJsonData} from '../../../assets/Storage/storage';
import useTicketsRepliesListener from '../../../assets/constants/Firebase/TicketsListener';
import { useAppTranslation } from '../../../context';

const ChatSupport = ({route}) => {
  const {ticketId} = route.params;
  const {t} = useAppTranslation();
  const navigation = useNavigation();
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef(null);
  const [ticket, setTicket] = useState(null);
  const [user, setUser] = useState(null);

  const {replies: firebaseMessages, loading: firebaseLoading} =
    useTicketsRepliesListener(ticketId);
  const [messages, setMessages] = useState([]);
  const [apiMessages, setApiMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const getMessages = async () => {
    try {
      const response = await GetMessages(ticketId);
      setTicket(response.data);
      setApiMessages(response.data.replies || []);
      console.log('ticket data', response.data);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const getUser = async () => {
    try {
     const response = await getStoreJsonData('user');
      setUser(response);
      console.log('user is',response);
      
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getMessages();
    getUser();
  }, []);

  useEffect(() => {
    let mergedMessages = [];

    if (apiMessages && apiMessages.length > 0) {
      mergedMessages = [...apiMessages];
    }

    if (firebaseMessages && firebaseMessages.length > 0) {
      const firebaseMap = new Map();
      firebaseMessages.forEach(msg => {
        firebaseMap.set(msg.id, msg);
      });

      mergedMessages = mergedMessages.map(apiMsg => {
        const firebaseMsg = firebaseMap.get(apiMsg.id);
        if (firebaseMsg) {
          firebaseMap.delete(apiMsg.id);
          return firebaseMsg;
        }
        return apiMsg;
      });

      firebaseMap.forEach(firebaseMsg => {
        mergedMessages.push(firebaseMsg);
      });
    }

    mergedMessages.sort((a, b) => {
      const timeA = new Date(a.created_at || a.timestamp || 0).getTime();
      const timeB = new Date(b.created_at || b.timestamp || 0).getTime();
      return timeA - timeB;
    });

    setMessages(mergedMessages);
  }, [apiMessages, firebaseMessages]);

  useEffect(() => {
    if (!firebaseLoading) {
      setLoading(false);
    }
  }, [firebaseLoading]);

  const isLoading = loading || firebaseLoading;

  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current.scrollToEnd({animated: true});
      }, 100);
    }
  }, [messages]);

  const handleSendMessage = async (text = null) => {
    setMessage('');
    const messageText = text || message.trim();
    if (messageText === '') {
      return;
    }
    try {
      await sendMessage(ticketId, messageText);
      setMessage('');
      setIsTyping(false);
    } catch (error) {
      console.log('new log: ', error?.response?.data);
    }
    setMessage('');
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  const renderMessage = ({item}) => {
    const isUser = item.replier_id === user?.id;
    const parseTimestamp = value => {
      if (!value) {
        return undefined;
      } else if (value instanceof Date) {
        return value;
      } else if (typeof value === 'string') {
        const trimmed = value.trim();

        if (!isNaN(Date.parse(trimmed))) {
          return new Date(trimmed);
        }

        const lower = trimmed.toLowerCase();
        if (lower === 'just now') {
          return new Date();
        }

        const match = lower.match(
          /^(an?|\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/,
        );
        if (match) {
          const amountToken = match[1];
          const unit = match[2];

          const amount =
            amountToken === 'a' || amountToken === 'an'
              ? 1
              : parseInt(amountToken, 10);
          if (!isNaN(amount)) {
            const now = new Date();

            const subtractMsByUnit = {
              second: 1000,
              minute: 60 * 1000,
              hour: 60 * 60 * 1000,
              day: 24 * 60 * 60 * 1000,
              week: 7 * 24 * 60 * 60 * 1000,
              month: 30 * 24 * 60 * 60 * 1000,
              year: 365 * 24 * 60 * 60 * 1000,
            };

            const ms = subtractMsByUnit[unit];
            if (ms) {
              return new Date(now.getTime() - amount * ms);
            }
          }
        }
      } else if (typeof value === 'number') {
        return new Date(value * 1000);
      } else {
        return undefined;
      }
    };

    const timestamp =
      item.created_at || item.timestamp || item.server_timestamp;
    const parsedTime = parseTimestamp(timestamp);

    const formatTime = time => {
      if (!time) {
        return item.created_at_human || 'Just now';
      }

      if (time instanceof Date) {
        return time.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      return item.created_at_human || 'Just now';
    };
    return (
      <View
        style={[
          styles.messageContainer,
          isUser ? styles.userMessage : styles.supportMessage,
        ]}>
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.supportBubble,
          ]}>
          <CustomText
            variant="body"
            style={[
              styles.messageText,
              isUser ? styles.userMessageText : styles.supportMessageText,
            ]}>
            {item.message}
          </CustomText>
          <CustomText
            variant="small"
            style={[
              styles.timestamp,
              isUser ? styles.userTimestamp : styles.supportTimestamp,
            ]}>
            {formatTime(parsedTime)}
          </CustomText>
        </View>
      </View>
    );
  };

  const renderTypingIndicator = () => {
    if (!isTyping) {
      return null;
    }

    return (
      <View style={styles.typingContainer}>
        <View style={styles.typingBubble}>
          <View style={styles.typingDots}>
            <View style={[styles.dot, styles.dot1]} />
            <View style={[styles.dot, styles.dot2]} />
            <View style={[styles.dot, styles.dot3]} />
          </View>
          <CustomText variant="small" style={styles.typingText}>
            {t('support.chatSupport.typing')}
          </CustomText>
        </View>
      </View>
    );
  };

  return (
    <MainContainer backgroundColor={colors.background}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <Ionicons
              name={I18nManager.isRTL ? 'chevron-forward' : 'chevron-back'}
              size={scale(24)}
              color={colors.black}
            />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.supportAvatar}>
              <Ionicons name="headset" size={scale(20)} color={colors.white} />
            </View>
            {!loading && (
              <View style={styles.headerText}>
                <View style={styles.headerTitleContainer}>
                  <CustomText variant="body" style={styles.headerTitle}>
                    {ticket?.title}
                  </CustomText>
                  <View
                    style={[
                      styles.headerPriorityContainer,
                      {
                        backgroundColor:
                          ticket?.priority === 'high'
                            ? colors.priorityHigh
                            : ticket?.priority === 'medium'
                            ? colors.priorityMedium
                            : colors.priorityLow,
                      },
                    ]}>
                    <CustomText variant="small" style={styles.headerPriority}>
                      {t(`support.supportTickets.${ticket?.priority.toLowerCase()}`)}
                    </CustomText>
                  </View>
                </View>
                <CustomText variant="caption" style={styles.headerSubtitle}>
                  {ticket?.ticket_category?.name}
                </CustomText>
                <CustomText variant="caption" style={styles.headerStatus}>
                  {ticket?.status}
                </CustomText>
              </View>
            )}
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <CustomText variant="body" style={styles.loadingText}>
              {t('common.loading')}
            </CustomText>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderMessage}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContainer}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={renderTypingIndicator}
          />
        )}

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            {/* <TouchableOpacity style={styles.attachButton}>
              <Ionicons name="attach" size={scale(20)} color={colors.textSecondary} />
            </TouchableOpacity> */}
            <CustomTextInput
              style={styles.textInput}
              value={message}
              onChangeText={setMessage}
              placeholder={t('support.chatSupport.typeMessage')}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                message.trim() === '' && styles.sendButtonDisabled,
              ]}
              onPress={() => handleSendMessage()}
              disabled={message.trim() === ''}>
              <Ionicons
                name="send"
                size={scale(20)}
                color={message.trim() === '' ? colors.textDisabled : colors.white}
                style={{
                  transform: [{rotateY: I18nManager.isRTL ? '180deg' : '0deg'}],
                }}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </MainContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingTop: screenHeight * 0.06,
  },
  backButton: {
    padding: scale(8),
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  supportAvatar: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12),
  },
  headerText: {
    alignItems: 'flex-start',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerPriorityContainer: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(4),
    borderRadius: scale(20),
    marginHorizontal: scale(12),
  },
  headerPriority: {
    color: colors.white,
    fontWeight: '500',
  },
  headerTitle: {
    fontWeight: '600',
    color: colors.black,
  },
  headerSubtitle: {
    color: colors.text,
    fontWeight: '500',
  },
  headerStatus: {
    color: colors.secondary,
    fontWeight: '500',
  },
  moreButton: {
    padding: scale(8),
  },
  quickResponsesContainer: {
    backgroundColor: colors.white,
    paddingVertical: scale(12),
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingTop: scale(10),
  },
  quickResponsesTitle: {
    color: colors.textSecondary,
    marginBottom: scale(8),
    paddingHorizontal: scale(16),
  },
  quickResponsesScroll: {
    paddingHorizontal: scale(16),
  },
  quickResponseButton: {
    backgroundColor: colors.background,
    paddingHorizontal: scale(16),
    paddingVertical: scale(8),
    borderRadius: scale(20),
    marginRight: scale(8),
    borderWidth: 1,
    borderColor: colors.divider,
  },
  quickResponseText: {
    color: colors.text,
  },
  messagesList: {
    flex: 1,
  },
  messagesContainer: {
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
  },
  messageContainer: {
    marginBottom: scale(12),
  },
  userMessage: {
    alignItems: I18nManager.isRTL ? 'flex-start' : 'flex-end',
  },
  supportMessage: {
    alignItems: I18nManager.isRTL ? 'flex-end' : 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
    borderRadius: scale(20),
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: scale(4),
  },
  supportBubble: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: scale(4),
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  messageText: {
    lineHeight: scale(20),
  },
  userMessageText: {
    color: colors.white,
  },
  supportMessageText: {
    color: colors.black,
  },
  timestamp: {
    marginTop: scale(4),
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'right',
  },
  supportTimestamp: {
    color: colors.textLight,
  },
  typingContainer: {
    alignItems: 'flex-start',
    marginBottom: scale(12),
  },
  typingBubble: {
    backgroundColor: colors.white,
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
    borderRadius: scale(20),
    borderBottomLeftRadius: scale(4),
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  typingDots: {
    flexDirection: 'row',
    marginRight: scale(8),
  },
  dot: {
    width: scale(6),
    height: scale(6),
    borderRadius: scale(3),
    backgroundColor: colors.textLight,
    marginHorizontal: scale(2),
  },
  dot1: {
    animationName: 'typing1',
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
  },
  dot2: {
    animationName: 'typing2',
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
  },
  dot3: {
    animationName: 'typing3',
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
  },
  typingText: {
    color: colors.textLight,
  },
  inputContainer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.background,
    borderRadius: scale(25),
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  },
  attachButton: {
    padding: scale(8),
    marginRight: scale(4),
  },
  textInput: {
    flex: 1,
    color: colors.black,
    maxHeight: scale(100),
    paddingVertical: scale(8),
    paddingHorizontal: scale(8),
  },
  sendButton: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(18),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: scale(4),
  },
  sendButtonDisabled: {
    backgroundColor: colors.divider,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scale(40),
  },
  loadingText: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
});

export default ChatSupport;
