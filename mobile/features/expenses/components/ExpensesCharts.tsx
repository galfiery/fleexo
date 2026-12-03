import {
  BarClickHandler,
  ExpensesStatisticsOverview,
} from "../dto/expense-overview.dto";
import { ChartType } from "./charts/ChartToggle";
import ExpensePeriodChart from "./charts/ExpensePeriodChart";
import IncomeExpenseRatioChart from "./charts/IncomeExpenseRatioChart";
import NetBalanceChart from "./charts/NetBalanceChart";
import SparklineChart from "./charts/SparklineChart";

type Props = {
  overview: ExpensesStatisticsOverview | null;
  currency: string;
  chartType?: ChartType;
  onBarClick: BarClickHandler;
  selectedIndex?: number | null;
};

// A side-by-side income/expense comparison isn't meaningful when one side
// has no entries at all in the current range — there'd be nothing to weigh
// the other side against. Applies to both the netBalance bar chart and the
// ratio donut, since both are strictly income-vs-expense comparisons.
// Exported so the toggle that lets the user pick a chart type can hide the
// option entirely rather than switching to it and rendering nothing.
export const isChartTypeAvailable = (
  chartType: ChartType,
  overview: ExpensesStatisticsOverview | null | undefined,
): boolean => {
  if (chartType !== "netBalance" && chartType !== "ratio") return true;
  const expenses = overview?.expenses ?? [];
  const hasIncome = expenses.some((e) => e.isIncome);
  const hasExpense = expenses.some((e) => !e.isIncome);
  return hasIncome && hasExpense;
};

export const ExpensesChart = ({
  overview,
  currency,
  chartType = "bar",
  onBarClick,
  selectedIndex,
}: Props) => {
  const props = {
    expensesStatistics: overview?.expensesStatistics,
    currency,
    onBarClick,
  };

  if (chartType === "sparkline") {
    return <SparklineChart {...props} />;
  }

  if (chartType === "netBalance") {
    if (!isChartTypeAvailable(chartType, overview)) return null;
    return <NetBalanceChart {...props} selectedIndex={selectedIndex} />;
  }

  if (chartType === "ratio") {
    if (!isChartTypeAvailable(chartType, overview)) return null;
    return (
      <IncomeExpenseRatioChart
        expensesStatistics={overview?.expensesStatistics}
        currency={currency}
      />
    );
  }

  return <ExpensePeriodChart {...props} selectedIndex={selectedIndex} />;
};
