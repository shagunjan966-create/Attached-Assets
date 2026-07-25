import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { today, calcTeacherStats, formatDate } from '@/utils/helpers';
import * as Haptics from 'expo-haptics';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

const QUICK_PROMPTS = [
  'Who is absent today?',
  'Which teachers have attendance below 80%?',
  'Who forgot checkout?',
  'Show me pending leave requests',
  'Which teacher has perfect attendance?',
  'Give monthly attendance summary',
];

// AI engine: answers questions from real app data
function processQuery(query: string, context: {
  teachers: ReturnType<typeof useApp>['teachers'],
  attendance: ReturnType<typeof useApp>['attendance'],
  leaves: ReturnType<typeof useApp>['leaves'],
}): string {
  const q = query.toLowerCase();
  const { teachers, attendance, leaves } = context;
  const todayStr = today();
  const todayAtt = attendance.filter(r => r.date === todayStr);
  const activeTeachers = teachers.filter(t => t.isActive);

  if (q.includes('absent') && (q.includes('today') || q.includes('present'))) {
    const absent = activeTeachers.filter(t => {
      const r = todayAtt.find(a => a.teacherId === t.id);
      return !r || r.status === 'absent';
    });
    if (absent.length === 0) return '✅ All active teachers are present today! Great attendance.';
    return `📋 **Absent today (${formatDate(todayStr)}):**\n${absent.map(t => `• ${t.fullName} (${t.subject})`).join('\n')}\n\nTotal: ${absent.length} teacher(s) absent out of ${activeTeachers.length}.`;
  }

  if (q.includes('late') && q.includes('today')) {
    const late = todayAtt.filter(r => r.status === 'late');
    if (late.length === 0) return '✅ No late arrivals today. Excellent punctuality!';
    const names = late.map(r => {
      const t = teachers.find(x => x.id === r.teacherId);
      return `• ${t?.fullName ?? 'Unknown'} — checked in at ${r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}`;
    });
    return `⏰ **Late arrivals today:**\n${names.join('\n')}`;
  }

  if (q.includes('checkout') || q.includes('check-out') || q.includes('check out')) {
    const missed = todayAtt.filter(r => r.checkIn && !r.checkOut);
    if (missed.length === 0) return '✅ All checked-in teachers have also checked out today.';
    const names = missed.map(r => {
      const t = teachers.find(x => x.id === r.teacherId);
      return `• ${t?.fullName ?? 'Unknown'}`;
    });
    return `⚠️ **Missed checkout today:**\n${names.join('\n')}\n\nPlease remind them to check out.`;
  }

  if ((q.includes('below') && q.includes('%')) || q.includes('low attendance') || q.includes('attendance below')) {
    const threshold = 80;
    const lowAtt = activeTeachers
      .map(t => {
        const recs = attendance.filter(r => r.teacherId === t.id);
        const stats = calcTeacherStats(recs);
        return { teacher: t, stats };
      })
      .filter(x => x.stats.attendancePercentage < threshold && x.stats.totalWorkingDays > 0)
      .sort((a, b) => a.stats.attendancePercentage - b.stats.attendancePercentage);

    if (lowAtt.length === 0) return `✅ All teachers have attendance above ${threshold}%. Great performance!`;
    return `🔴 **Teachers with attendance below ${threshold}%:**\n${lowAtt.map(x => `• ${x.teacher.fullName}: ${x.stats.attendancePercentage}%`).join('\n')}\n\n💡 *Recommendation: Schedule a meeting with these teachers to understand challenges.*`;
  }

  if (q.includes('perfect attendance') || q.includes('100%') || q.includes('best attendance')) {
    const perfect = activeTeachers
      .map(t => {
        const recs = attendance.filter(r => r.teacherId === t.id);
        const stats = calcTeacherStats(recs);
        return { teacher: t, stats };
      })
      .filter(x => x.stats.attendancePercentage >= 95 && x.stats.totalWorkingDays > 0)
      .sort((a, b) => b.stats.attendancePercentage - a.stats.attendancePercentage);

    if (perfect.length === 0) return '📊 No teachers have 95%+ attendance yet this period.';
    return `🌟 **Top attendance performers:**\n${perfect.map(x => `• ${x.teacher.fullName}: ${x.stats.attendancePercentage}%`).join('\n')}\n\n💡 *Recommendation: Recognize these teachers for their dedication!*`;
  }

  if (q.includes('pending leave') || q.includes('leave request') || q.includes('leave pending')) {
    const pending = leaves.filter(l => l.status === 'pending');
    if (pending.length === 0) return '✅ No pending leave requests at this time.';
    const details = pending.map(l => {
      const t = teachers.find(x => x.id === l.teacherId);
      return `• ${t?.fullName ?? 'Unknown'} — ${l.type} leave from ${formatDate(l.startDate)} to ${formatDate(l.endDate)}`;
    });
    return `📋 **Pending leave requests (${pending.length}):**\n${details.join('\n')}\n\n💡 Please review and take action promptly.`;
  }

  if (q.includes('summary') || q.includes('overview') || q.includes('report')) {
    const present = todayAtt.filter(r => ['present', 'late', 'half-day'].includes(r.status)).length;
    const absent = activeTeachers.length - present;
    const late = todayAtt.filter(r => r.status === 'late').length;
    const onLeave = todayAtt.filter(r => r.status === 'on-leave').length;
    const pct = activeTeachers.length > 0 ? Math.round((present / activeTeachers.length) * 100) : 0;
    return `📊 **Daily Attendance Summary — ${formatDate(todayStr)}**\n\n` +
      `👥 Total Staff: ${activeTeachers.length}\n` +
      `✅ Present: ${present}\n` +
      `⏰ Late: ${late}\n` +
      `❌ Absent: ${absent}\n` +
      `🏖️ On Leave: ${onLeave}\n` +
      `📈 Attendance Rate: ${pct}%\n\n` +
      `${pct >= 90 ? '🌟 Excellent turnout today!' : pct >= 75 ? '📉 Moderate attendance. Follow up with absent teachers.' : '⚠️ Low attendance today. Action recommended.'}`;
  }

  if (q.includes('who is present') || q.includes('present today')) {
    const presentRecs = todayAtt.filter(r => ['present', 'late', 'half-day'].includes(r.status));
    if (presentRecs.length === 0) return '📋 No check-ins recorded yet today.';
    const names = presentRecs.map(r => {
      const t = teachers.find(x => x.id === r.teacherId);
      return `• ${t?.fullName ?? 'Unknown'} (${r.status})`;
    });
    return `✅ **Present today:**\n${names.join('\n')}`;
  }

  if (q.includes('total') || q.includes('how many teacher')) {
    const active = activeTeachers.length;
    const inactive = teachers.filter(t => !t.isActive).length;
    return `👥 **Staff Summary:**\n• Total teachers: ${teachers.length}\n• Active: ${active}\n• Inactive: ${inactive}`;
  }

  if (q.includes('improve') || q.includes('suggest') || q.includes('recommendation')) {
    const stats = activeTeachers.map(t => {
      const recs = attendance.filter(r => r.teacherId === t.id);
      return calcTeacherStats(recs);
    });
    const avgAtt = stats.length > 0 ? Math.round(stats.reduce((s, x) => s + x.attendancePercentage, 0) / stats.length) : 0;
    const avgLate = stats.length > 0 ? Math.round(stats.reduce((s, x) => s + x.latePercentage, 0) / stats.length) : 0;
    return `💡 **Improvement Recommendations:**\n\n` +
      `• Average attendance: ${avgAtt}% ${avgAtt < 85 ? '(needs improvement)' : '(good)'}\n` +
      `• Average late rate: ${avgLate}% ${avgLate > 10 ? '(high — review policies)' : '(acceptable)'}\n\n` +
      `**Suggestions:**\n` +
      `1. Send automated reminders 15 min before work start\n` +
      `2. Review leave balances monthly\n` +
      `3. Recognize teachers with perfect attendance\n` +
      `4. Follow up with frequently absent staff\n` +
      `5. Enable biometric check-in for accuracy`;
  }

  return `🤔 I can help you with:\n• Who is absent/present today?\n• Teachers with low attendance\n• Missed checkouts\n• Pending leave requests\n• Attendance summaries & reports\n• Performance recommendations\n\nTry asking one of the quick questions above!`;
}

export default function AIScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const app = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "👋 Hello! I'm your AI attendance assistant. I can answer questions about staff attendance, leaves, and performance.\n\nI only provide insights and recommendations — never take automatic actions.\n\nHow can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const listRef = useRef<FlatList>(null);

  const context = useMemo(() => ({
    teachers: app.teachers,
    attendance: app.attendance,
    leaves: app.leaves,
  }), [app.teachers, app.attendance, app.leaves]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput('');

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: trimmed,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);

    // Simulate thinking delay
    setTimeout(() => {
      const response = processQuery(trimmed, context);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsThinking(false);
    }, 800);
  };

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isUser = item.role === 'user';
    return (
      <Animated.View
        entering={FadeInDown.duration(200)}
        style={[styles.msgWrap, isUser && styles.msgWrapUser]}
      >
        {!isUser && (
          <LinearGradient colors={['#1B2A4A', '#243B68']} style={styles.aiBubble}>
            <Feather name="cpu" size={14} color="#F59E0B" />
          </LinearGradient>
        )}
        <View style={[
          styles.bubble,
          isUser
            ? { backgroundColor: colors.accent }
            : { backgroundColor: colors.card },
        ]}>
          <Text style={[
            styles.bubbleText,
            { color: isUser ? '#FFFFFF' : colors.foreground },
          ]}>
            {item.text}
          </Text>
          <Text style={[styles.timestamp, { color: isUser ? 'rgba(255,255,255,0.6)' : colors.mutedForeground }]}>
            {item.timestamp.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={['#1B2A4A', '#243B68']}
        style={[styles.header, { paddingTop: topPad + 8 }]}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>AI Assistant</Text>
          <Text style={styles.headerSub}>Powered by attendance data</Text>
        </View>
        <View style={styles.aiIndicator}>
          <View style={styles.aiDot} />
          <Text style={styles.aiLabel}>Live</Text>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {/* Quick prompts */}
        <View style={[styles.quickWrap, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <FlatList
            horizontal
            data={QUICK_PROMPTS}
            keyExtractor={p => p}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}
            renderItem={({ item: prompt }) => (
              <TouchableOpacity
                style={[styles.quickPill, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => sendMessage(prompt)}
              >
                <Text style={[styles.quickText, { color: colors.foreground }]}>{prompt}</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          renderItem={renderMessage}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isThinking ? (
              <View style={styles.thinkingWrap}>
                <LinearGradient colors={['#1B2A4A', '#243B68']} style={styles.aiBubble}>
                  <Feather name="cpu" size={14} color="#F59E0B" />
                </LinearGradient>
                <View style={[styles.thinking, { backgroundColor: colors.card }]}>
                  <Text style={[styles.thinkingText, { color: colors.mutedForeground }]}>Analyzing data...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Input */}
        <View style={[
          styles.inputBar,
          { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 8 },
        ]}>
          <TextInput
            style={[styles.chatInput, { backgroundColor: colors.muted, color: colors.foreground }]}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about attendance..."
            placeholderTextColor={colors.mutedForeground}
            onSubmitEditing={() => sendMessage(input)}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: colors.accent }, (!input.trim() || isThinking) && { opacity: 0.5 }]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || isThinking}
          >
            <Feather name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  headerSub: { fontSize: 11, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)' },
  aiIndicator: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  aiDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  aiLabel: { fontSize: 12, color: '#10B981', fontFamily: 'Inter_600SemiBold' },
  quickWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  quickPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  quickText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  msgWrap: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  msgWrapUser: { flexDirection: 'row-reverse' },
  aiBubble: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 14 },
  bubbleText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 21 },
  timestamp: { fontSize: 10, fontFamily: 'Inter_400Regular', marginTop: 6, textAlign: 'right' },
  thinkingWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thinking: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 },
  thinkingText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  chatInput: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, fontSize: 14, fontFamily: 'Inter_400Regular' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
