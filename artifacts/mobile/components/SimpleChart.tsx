import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';

interface BarData {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarData[];
  height?: number;
  showValues?: boolean;
}

export function BarChart({ data, height = 140, showValues = true }: BarChartProps) {
  const colors = useColors();
  if (!data.length) return null;

  const maxValue = Math.max(...data.map(d => d.value), 1);
  const svgWidth = 320;
  const chartHeight = height - 30;
  const barWidth = Math.min(24, (svgWidth / data.length) * 0.55);
  const gap = svgWidth / data.length;

  return (
    <View style={[styles.container, { height }]}>
      <Svg width="100%" height={height} viewBox={`0 0 ${svgWidth} ${height}`}>
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map(fraction => {
          const y = chartHeight - chartHeight * fraction;
          return (
            <Line
              key={fraction}
              x1={0}
              y1={y}
              x2={svgWidth}
              y2={y}
              stroke={colors.border}
              strokeWidth={0.8}
              strokeDasharray="4 4"
            />
          );
        })}
        {data.map((item, i) => {
          const barHeight = Math.max(4, (item.value / maxValue) * chartHeight);
          const x = gap * i + gap / 2;
          const y = chartHeight - barHeight;
          const fill = item.color ?? colors.primary;
          return (
            <React.Fragment key={i}>
              <Rect
                x={x - barWidth / 2}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={6}
                fill={fill}
                fillOpacity={0.85}
              />
              {showValues && item.value > 0 && (
                <SvgText
                  x={x}
                  y={y - 4}
                  fontSize={9}
                  fill={colors.mutedForeground}
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {item.value}
                </SvgText>
              )}
              <SvgText
                x={x}
                y={height - 4}
                fontSize={10}
                fill={colors.mutedForeground}
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

interface DonutData {
  value: number;
  color: string;
  label: string;
}

interface DonutChartProps {
  data: DonutData[];
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}

export function DonutChart({ data, size = 120, centerLabel, centerValue }: DonutChartProps) {
  const colors = useColors();
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return null;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 16;
  const strokeWidth = 16;

  let startAngle = -Math.PI / 2;
  const arcs: { path: string; color: string }[] = [];

  for (const item of data) {
    const angle = (item.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const x1 = cx + radius * Math.cos(startAngle);
    const y1 = cy + radius * Math.sin(startAngle);
    const x2 = cx + radius * Math.cos(endAngle);
    const y2 = cy + radius * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    arcs.push({
      path: `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      color: item.color,
    });
    startAngle = endAngle;
  }

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        {arcs.map((arc, i) => (
          <Rect
            key={i}
            fill="none"
            stroke={arc.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        ))}
        {data.map((item, i) => {
          const angle = (item.value / total) * 2 * Math.PI;
          const prev = data.slice(0, i).reduce((s, d) => s + (d.value / total) * 2 * Math.PI, -Math.PI / 2);
          const mid = prev + angle / 2;
          const x = cx + radius * Math.cos(mid);
          const y = cy + radius * Math.sin(mid);
          return (
            <Rect
              key={'arc' + i}
              x={x - strokeWidth / 2}
              y={y - strokeWidth / 2}
              width={strokeWidth}
              height={strokeWidth}
              fill={item.color}
              rx={strokeWidth / 4}
            />
          );
        })}
        {centerValue && (
          <SvgText x={cx} y={cy - 4} fontSize={20} fill={colors.foreground} textAnchor="middle" fontWeight="bold">
            {centerValue}
          </SvgText>
        )}
        {centerLabel && (
          <SvgText x={cx} y={cy + 14} fontSize={11} fill={colors.mutedForeground} textAnchor="middle">
            {centerLabel}
          </SvgText>
        )}
      </Svg>
      <View style={styles.legend}>
        {data.map((item, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={[styles.legendLabel, { color: colors.mutedForeground }]}>
              {item.label} ({item.value})
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontFamily: 'Inter_400Regular' },
});
