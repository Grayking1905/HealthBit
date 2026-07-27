/**
 * AssistantScreen — AI Chat UI
 * Modern clean design
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { CleanCard } from '../components/CleanCard';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

export function AssistantScreen() {
  const { colors, radii, shadows } = useTheme();
  const [inputText, setInputText] = useState('');
  
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'bot', text: 'Hi, John!\nHow can I help you today?' },
    { id: '2', sender: 'user', text: 'Why is my Vitamin D result marked low?' },
    { id: '3', sender: 'bot', text: 'Your Vitamin D level is 28 ng/mL, which is slightly below the normal range (30-100 ng/mL). This may indicate mild deficiency. Sun exposure and dietary sources like fish or fortified foods can help, but consult your doctor for supplements if needed.' },
  ]);

  const BotAvatar = () => (
    <View style={[styles.botAvatar, { borderColor: colors.primary }]}>
      <Text style={[styles.botAvatarIcon, { color: colors.primary }]}>+</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <KeyboardAvoidingView 
          style={styles.flex} 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.inkPrimary }]}>VTH Health Assistant</Text>
          </View>

          {/* Chat Area */}
          <ScrollView contentContainerStyle={styles.chatScroll} showsVerticalScrollIndicator={false}>
            {messages.map((msg) => (
              <View 
                key={msg.id} 
                style={[
                  styles.messageRow, 
                  msg.sender === 'user' ? styles.messageRowUser : styles.messageRowBot
                ]}
              >
                {msg.sender === 'bot' && <BotAvatar />}
                <View 
                  style={[
                    styles.messageBubble, 
                    msg.sender === 'user' 
                      ? [styles.bubbleUser, { backgroundColor: colors.canvas }] // Reference shows user bubble blends with bg but has soft tint
                      : [styles.bubbleBot, { backgroundColor: colors.cardBg }] // Or we can use CleanCard styles
                  ]}
                >
                  <Text style={[
                    styles.messageText, 
                    { color: colors.inkPrimary, fontWeight: msg.sender === 'user' ? '500' : '400' }
                  ]}>
                    {msg.text}
                  </Text>
                </View>
                {msg.sender === 'user' && <View style={styles.userAvatarPlaceholder} />}
              </View>
            ))}
          </ScrollView>

          {/* Input Area */}
          <View style={[styles.inputContainer, { paddingBottom: 110 }]}> 
            <View style={[styles.inputWrapper, { backgroundColor: colors.cardBg, borderRadius: radii.lg, ...shadows.card }]}>
              <TextInput
                style={[styles.input, { color: colors.inkPrimary }]}
                placeholder="Ask me anything ..."
                placeholderTextColor={colors.inkSecondary}
                value={inputText}
                onChangeText={setInputText}
              />
              <Pressable style={[styles.sendButton, { backgroundColor: colors.canvas }]}>
                <Text style={[styles.sendIcon, { color: colors.inkPrimary }]}>↑</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  chatScroll: {
    padding: 24,
    gap: 24,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  messageRowBot: {
    paddingRight: 40, // don't stretch to right edge
  },
  messageRowUser: {
    paddingLeft: 40,
    justifyContent: 'flex-end',
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  botAvatarIcon: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 20,
  },
  userAvatarPlaceholder: {
    width: 32,
  },
  messageBubble: {
    padding: 16,
    borderRadius: 20,
    flex: 1,
  },
  bubbleBot: {
    borderTopLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  bubbleUser: {
    borderTopRightRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.03)', // subtle tint
  },
  messageText: {
    ...typography.body,
    lineHeight: 24,
  },
  inputContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendIcon: {
    fontSize: 20,
    fontWeight: '600',
  },
});
