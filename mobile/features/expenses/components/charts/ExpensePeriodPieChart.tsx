import { useTheme } from "@/features/theme/useTheme";
import React, { useCallback, useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { calculateBalance } from "../../utils/expenses-utils";

export type PieChartItem = {
  id: string;
  label: string;
  icon?: string;
  color: string;
  value: number;
  meta?: unknown;
};

type PieChartProps = {
  data: PieChartItem[];
  currency?: string;
  size?: number;
  onSlicePress?: (item: PieChartItem, index: number) => void;
  showTotal?: boolean;
  showLabels?: boolean;
  // Replaces the default icon-badge label with custom content (e.g. a
  // name + value stack) anchored at the same per-slice position. Meant for
  // charts with few, distinct slices — a text label per slice would get
  // crowded on a many-category breakdown, which is why this is opt-in
  // rather than the default.
  renderLabel?: (item: PieChartItem, index: number) => React.ReactNode;
};

const DEFAULT_CHART_SIZE = 180;
const MIN_CHART_SIZE = 120;
// Room reserved around the donut for slice labels.
const ICON_LABEL_RESERVE = 44;
const TEXT_LABEL_RESERVE = 76;
const ICON_BOX = 32;
// Wide enough for a 2-decimal formatted amount (e.g. "€ 1.234,56").
const TEXT_BOX_WIDTH = 104;
const TEXT_BOX_HEIGHT = 36;
// Gap between the donut's outer edge and the label's anchor point.
const ICON_OFFSET = 22;
const TEXT_OFFSET = 40;

export default function PieChart({
  data,
  size,
  onSlicePress,
  showTotal = true,
  showLabels = true,
  currency = "€",
  renderLabel,
}: PieChartProps) {
  const { colors } = useTheme();
  const [containerWidth, setContainerWidth] = useState(0);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  }, []);

  const labelReserve = !showLabels
    ? 0
    : renderLabel
      ? TEXT_LABEL_RESERVE
      : ICON_LABEL_RESERVE;
  const labelOffset = renderLabel ? TEXT_OFFSET : ICON_OFFSET;
  const availableForChart = containerWidth
    ? containerWidth - labelReserve * 2
    : DEFAULT_CHART_SIZE;

  const chartSize =
    size ??
    Math.max(MIN_CHART_SIZE, Math.min(DEFAULT_CHART_SIZE, availableForChart));
  const radius = chartSize / 2;
  const innerRadius = radius * 0.55;
  const canvasWidth = chartSize + labelReserve * 2;
  const canvasHeight = chartSize + labelReserve * 2;
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  const total = useMemo(
    () => data.reduce((sum, d) => sum + d.value, 0),
    [data],
  );

  if (!data.length || total === 0) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No data
        </Text>
      </View>
    );
  }

  const normalizedData =
    data.length === 1 ? [{ ...data[0], value: total }] : data;

  let startAngle = -Math.PI / 2;

  const slices = normalizedData.map((item) => {
    const angle = (item.value / total) * Math.PI * 2;
    const midAngle = startAngle + angle / 2;

    const x1 = cx + radius * Math.cos(startAngle);
    const y1 = cy + radius * Math.sin(startAngle);
    const x2 = cx + radius * Math.cos(startAngle + angle);
    const y2 = cy + radius * Math.sin(startAngle + angle);

    const largeArc = angle > Math.PI ? 1 : 0;

    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    startAngle += angle;

    const labelX = cx + (radius + labelOffset) * Math.cos(midAngle);
    const labelY = cy + (radius + labelOffset) * Math.sin(midAngle);

    return { path, item, labelX, labelY };
  });

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <View style={{ width: canvasWidth, height: canvasHeight }}>
        <Svg width={canvasWidth} height={canvasHeight}>
          <G>
            {slices.map((slice) => (
              <Path
                key={slice.item.id}
                d={slice.path}
                fill={slice.item.color}
                stroke={colors.borderCard}
                strokeWidth={2}
                onPress={() =>
                  onSlicePress?.(slice.item, normalizedData.indexOf(slice.item))
                }
              />
            ))}

            {/* Donut hole */}
            <Circle
              cx={cx}
              cy={cy}
              r={innerRadius}
              fill={colors.pieDonutHole}
            />
          </G>
        </Svg>

        {/* Center total rendered as RN Text (overlaid) for better font support */}
        {showTotal && (
          <View
            style={[
              styles.centerLabel,
              { width: canvasWidth, height: canvasHeight },
            ]}
          >
            <Text
              style={[styles.centerText, { color: colors.expenseAmountText }]}
            >
              {currency + calculateBalance(total, 1)}
            </Text>
          </View>
        )}

        {/* Slice labels rendered as RN Text (overlaid) so emoji glyphs
            render reliably, unlike react-native-svg's Text on Android. */}
        {showLabels &&
          slices.map((slice, index) =>
            renderLabel ? (
              <View
                key={`label-${slice.item.id}`}
                pointerEvents="none"
                style={[
                  styles.textLabel,
                  {
                    left: slice.labelX - TEXT_BOX_WIDTH / 2,
                    top: slice.labelY - TEXT_BOX_HEIGHT / 2,
                  },
                ]}
              >
                {renderLabel(slice.item, index)}
              </View>
            ) : (
              <TouchableOpacity
                key={`label-${slice.item.id}`}
                style={[
                  styles.iconLabel,
                  {
                    left: slice.labelX - ICON_BOX / 2,
                    top: slice.labelY - ICON_BOX / 2,
                    backgroundColor: slice.item.color + "33",
                  },
                ]}
                onPress={() => onSlicePress?.(slice.item, index)}
                disabled={!onSlicePress}
                activeOpacity={onSlicePress ? 0.6 : 1}
              >
                <Text style={styles.iconLabelText}>{slice.item.icon}</Text>
              </TouchableOpacity>
            ),
          )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 12,
  },
  empty: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 12,
  },
  centerLabel: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: {
    fontSize: 14,
    fontWeight: "700",
  },
  textLabel: {
    position: "absolute",
    width: TEXT_BOX_WIDTH,
    height: TEXT_BOX_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLabel: {
    position: "absolute",
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: ICON_BOX / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLabelText: {
    fontSize: 14,
  },
});
