import React from "react";
import { useHomeScreen } from "../hooks/useHomeScreen";
import { HomeView } from "../views/HomeView";

export default function HomeScreen() {
  const home = useHomeScreen();

  return (
    <HomeView
      t={home.t}
      loggedUser={home.loggedUser}
      overview={home.overview}
      loadingOverview={home.loadingOverview}
      format={home.format}
      steps={home.steps}
      setFormat={home.setFormat}
      setSteps={home.setSteps}
      isAllPeriods={home.isAllPeriods}
      setAllPeriods={home.setAllPeriods}
      periodOptions={home.periodOptions}
      hasNoExpenses={home.hasNoExpenses}
      onDownloadPress={home.handleDownloadPress}
      onCategoryPress={home.handleCategoryPress}
    />
  );
}
