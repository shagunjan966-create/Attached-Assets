import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { Feather } from '@expo/vector-icons';
import {
  getDaysInMonth,
  getFirstDayOfMonth,
  formatMonthYear,
  today,
} from '@/utils/helpers';
import Animated, { FadeIn } from 'react-native-reanimated';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function holidayTypeColor(type: string): string {
  switch (type) {
    case 'government': return '#2563EB';
    case 'festival': return '#D97706';
    case 'institute': return '#7C3AED';
    case 'exam': return '#DC2626';
    case 'event': return '#059669';
    default: return '#64748B';
  }
}

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { holidays, attendance } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState<string | null>(today());

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayStr = today();

  const monthHolidays = useMemo(
    () => holidays.filter(h => {
      const d = new Date(h.date);
      return d.getFullYear() === year && d.getMonth() === month;
    }),
    [holidays, year, month],
  );

  const dayMap = useMemo(() => {
    const map: Record<string, { hasAttendance: boolean; isHoliday: boolean; holidayColor?: string }> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const holiday = holidays.find(h => h.date === dateStr);
      const hasAtt = attendance.some(r => r.date === dateStr && ['present', 'late'].includes(r.status));
      map[dateStr] = {
        hasAttendance: hasAtt,
        isHoliday: !!holiday,
        holidayColor: holiday ? holidayTypeColor(holiday.type) : undefined,
      };
    }
    return map;
  }, [daysInMonth, year, month, holidays, attendance]);

  const prev = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  };
  const next = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  };

  const selectedDateInfo = useMemo(() => {
    if (!selected) return null;
    const h = holidays.filter(h => h.date === selected);
    const att = attendance.filter(r => r.date === selected);
    return { holidays: h, attendance: att };
  }, [selected, holidays, attendance]);

  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Calendar</Text>
        {/* Nav */}
        <View style={styles.navRow}>
          <TouchableOpacity style={[styles.navBtn, { backgroundColor: colors.muted }]} onPress={prev}>
            <Feather name="chevron-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.monthLabel, { color: colors.foreground }]}>
            {MONTH_NAMES[month]} {year}
          </Text>
          <TouchableOpacity style={[styles.navBtn, { backgroundColor: colors.muted }]} onPress={next}>
            <Feather name="chevron-right" size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
      >
        {/* Day labels */}
        <View style={styles.dayLabels}>
          {DAY_LABELS.map(d => (
            <Text key={d} style={[styles.dayLabel, { color: colors.mutedForeground, width: `${100/7}%` as any }]}>
              {d}
            </Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <Animated.View entering={FadeIn.duration(250)} style={styles.grid}>
          {cells.map((day, i) => {
            if (!day) return <View key={`empty-${i}`} style={styles.cell} />;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const info = dayMap[dateStr];
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selected;
            const isWeekend = (firstDay + day - 1) % 7 === 0;

            return (
              <TouchableOpacity
                key={dateStr}
                style={[
                  styles.cell,
                  isSelected && { backgroundColor: colors.primary },
                  isToday && !isSelected && { backgroundColor: colors.accent + '25' },
                ]}
                onPress={() => setSelected(dateStr)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayNum,
                    { color: isWeekend ? colors.destructive : colors.foreground },
                    isSelected && { color: colors.primaryForeground },
                    isToday && !isSelected && { color: colors.accent, fontFamily: 'Inter_700Bold' },
                  ]}
                >
                  {day}
                </Text>
                <View style={styles.dots}>
                  {info?.isHoliday && (
                    <View style={[styles.dot, { backgroundColor: info.holidayColor ?? '#64748B' }]} />
                  )}
                  {info?.hasAttendance && !info?.isHoliday && (
                    <View style={[styles.dot, { backgroundColor: isSelected ? '#FFFFFF' : colors.success }]} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </Animated.View>

        {/* Legend */}
        <View style={[styles.legend, { backgroundColor: colors.card, marginHorizontal: 16, borderRadius: 14 }]}>
          {[
            { color: colors.success, label: 'Attendance present' },
            { color: '#2563EB', label: 'Government holiday' },
            { color: '#D97706', label: 'Festival' },
            { color: '#7C3AED', label: 'Institute holiday' },
            { color: '#DC2626', label: 'Exam day' },
            { color: '#059669', label: 'Event' },
          ].map((l, i) => (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: l.color }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{l.label}</Text>
            </View>
          ))}
        </View>

        {/* Selected day details */}
        {selected && selectedDateInfo && (
          <View style={[styles.detailCard, { backgroundColor: colors.card, marginHorizontal: 16, borderRadius: 14 }]}>
            <Text style={[styles.detailDate, { color: colors.foreground }]}>{selected}</Text>
            {selectedDateInfo.holidays.length > 0 ? (
              selectedDateInfo.holidays.map(h => (
                <View key={h.id} style={[styles.holidayRow, { backgroundColor: holidayTypeColor(h.type) + '18' }]}>
                  <Feather name="star" size={14} color={holidayTypeColor(h.type)} />
                  <Text style={[styles.holidayName, { color: holidayTypeColor(h.type) }]}>
                    {h.name} ({h.type})
                  </Text>
                </View>
              ))
            ) : null}
            {selectedDateInfo.attendance.length > 0 ? (
              <Text style={[styles.attInfo, { color: colors.mutedForeground }]}>
                {selectedDateInfo.attendance.length} attendance records
              </Text>
            ) : (
              <Text style={[styles.attInfo, { color: colors.mutedForeground }]}>No records for this date</Text>
            )}
          </View>
        )}

        {/* This month's holidays */}
        {monthHolidays.length > 0 && (
          <View style={{ marginHorizontal: 16, marginTop: 12 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>This Month's Events</Text>
            {monthHolidays.map(h => (
              <View
                key={h.id}
                style={[styles.holidayCard, { backgroundColor: colors.card, borderLeftColor: holidayTypeColor(h.type) }]}
              >
                <View>
                  <Text style={[styles.holidayCardName, { color: colors.foreground }]}>{h.name}</Text>
                  <Text style={[styles.holidayCardDate, { color: colors.mutedForeground }]}>{h.date}</Text>
                </View>
                <View style={[styles.typePill, { backgroundColor: holidayTypeColor(h.type) + '18' }]}>
                  <Text style={[styles.typeText, { color: holidayTypeColor(h.type) }]}>{h.type}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold', marginBottom: 14 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  dayLabels: { flexDirection: 'row', paddingHorizontal: 8, marginTop: 12 },
  dayLabel: { textAlign: 'center', fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, marginBottom: 16 },
  cell: { width: `${100 / 7}%` as any, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 2 },
  dayNum: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  dots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  legend: { padding: 16, marginBottom: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  detailCard: { padding: 16, marginBottom: 12 },
  detailDate: { fontSize: 15, fontFamily: 'Inter_700Bold', marginBottom: 10 },
  holidayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, marginBottom: 6 },
  holidayName: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  attInfo: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  sectionTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', marginBottom: 10 },
  holidayCard: { padding: 14, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderLeftWidth: 4 },
  holidayCardName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  holidayCardDate: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  typePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  typeText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
});
