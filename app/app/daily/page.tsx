import { ActivityScreen } from "@/components/app/activity";
import { DailyTabs } from "@/components/app/daily-tabs";
import { MealsScreen } from "@/components/app/meals";
import { QuickLog } from "@/components/app/quick-log";
import {
  getMyActivities,
  getMyCustomFoods,
  getMyDistanceUnit,
  getMyLanguage,
  getMyMealsToday,
  getMyWeightKg,
} from "@/lib/data/daily";
import { getMySettings } from "@/lib/data/settings";

export default async function DailyPage() {
  const [weightKg, distanceUnit, language, activities, meals, customFoods, settings] =
    await Promise.all([
      getMyWeightKg(),
      getMyDistanceUnit(),
      getMyLanguage(),
      getMyActivities(),
      getMyMealsToday(),
      getMyCustomFoods(),
      getMySettings(),
    ]);

  return (
    <DailyTabs
      quickLog={
        <QuickLog
          weightKg={weightKg}
          customFoods={customFoods}
          language={language}
          soundEnabled={settings.spokenReplies !== "off"}
        />
      }
      activity={
        <ActivityScreen
          initialActivities={activities}
          weightKg={weightKg}
          distanceUnit={distanceUnit}
        />
      }
      meals={<MealsScreen initialMeals={meals} initialCustomFoods={customFoods} />}
    />
  );
}
