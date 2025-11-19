import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { BarChart as RNBarChart } from 'react-native-chart-kit';
import { COLORS } from '@/utils/constants';

interface BarChartProps {
  data: {
    labels: string[];
    datasets: {
      data: number[];
    }[];
  };
  width?: number;
  height?: number;
  fromZero?: boolean;
  showValuesOnTopOfBars?: boolean;
  yAxisLabel?: string;
  yAxisSuffix?: string;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  width = Dimensions.get('window').width - 40,
  height = 220,
  fromZero = true,
  showValuesOnTopOfBars = true,
  yAxisLabel = '',
  yAxisSuffix = '',
}) => {
  const chartConfig = {
    backgroundColor: COLORS.background,
    backgroundGradientFrom: COLORS.background,
    backgroundGradientTo: COLORS.background,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(33, 33, 33, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: COLORS.primary,
    },
    propsForLabels: {
      fontSize: 12,
    },
  };

  return (
    <View style={styles.container}>
      <RNBarChart
        data={data}
        width={width}
        height={height}
        chartConfig={chartConfig}
        fromZero={fromZero}
        showValuesOnTopOfBars={showValuesOnTopOfBars}
        withInnerLines={false}
        withHorizontalLabels={true}
        withVerticalLabels={true}
        yAxisLabel={yAxisLabel}
        yAxisSuffix={yAxisSuffix}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});