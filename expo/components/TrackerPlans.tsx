import { View } from "react-native";

import { LoadProblemView } from "@/components/LoadStates";
import { Text } from "@/components/ui/Text";
import { listTrackerPlans } from "@/lib/api.gen";
import { hairline, useThemeColors } from "@/lib/theme";
import { priceText, savingPercent } from "@/lib/tracking";
import { useLoad } from "@/lib/use-load";

/** Shown in place of a tracker's map while tracking is not on for it: what a plan gives and what it costs. */
export function TrackerPlans({ petName, ended }: { petName: string; ended: boolean }) {
  const colors = useThemeColors();
  const { data, problem, reload } = useLoad("tracker-plans", listTrackerPlans);
  const plans = data?.plans ?? [];

  return (
    <View className="gap-group px-margin pt-group">
      <View className="gap-stack">
        <Text variant="title" accessibilityRole="header">
          {ended ? `${petName}'s plan has ended` : `Turn on tracking for ${petName}`}
        </Text>
        <Text className="text-muted-foreground">
          See where {petName} is on the map, set safe zones and know when the tracker's battery runs low.
        </Text>
      </View>
      {problem && !data ? (
        <LoadProblemView what="The plans" problem={problem} onRetry={reload} />
      ) : (
        <View className="gap-item">
          <View className="rounded-card bg-card" style={{ borderWidth: hairline, borderColor: colors.border }}>
            {data ? (
              plans.map((plan, index) => {
                const saving = savingPercent(plan, plans);
                return (
                  <View
                    key={plan.id}
                    accessible
                    accessibilityLabel={`${plan.name}, ${priceText(plan.priceEur)}${saving ? `, save ${saving}%` : ""}`}
                    className="min-h-[64px] flex-row items-center gap-item px-inset"
                    style={index > 0 ? { borderTopWidth: hairline, borderTopColor: colors.border } : undefined}
                  >
                    <View className="flex-1">
                      <Text className="font-strong">{plan.name}</Text>
                      {saving ? <Text variant="caption">Save {saving}%</Text> : null}
                    </View>
                    <Text className="font-heavy text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>
                      {priceText(plan.priceEur)}
                    </Text>
                  </View>
                );
              })
            ) : (
              <View accessibilityLabel="Loading" className="gap-item p-inset">
                <View className="h-[20px] w-3/5 rounded-control bg-muted" />
                <View className="h-[20px] w-2/5 rounded-control bg-muted" />
              </View>
            )}
          </View>
          <Text variant="caption">One plan covers one tracker and does not renew by itself.</Text>
        </View>
      )}
      <View className="rounded-card bg-secondary p-inset">
        <Text className="text-[15px] leading-[20px]">
          Buying a plan in the app isn't available yet. If this tracker already has a plan, pull down to check again.
        </Text>
      </View>
    </View>
  );
}
