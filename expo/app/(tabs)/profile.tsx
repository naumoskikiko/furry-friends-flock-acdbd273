import { View } from "react-native";

import { ProfileView } from "@/components/ProfileView";
import { Text } from "@/components/ui/Text";
import { getPerson, ME } from "@/lib/feed-data";

export default function MyProfileScreen() {
  const me = getPerson(ME);
  if (!me) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="text-center">Your profile couldn't be shown.</Text>
      </View>
    );
  }
  return <ProfileView person={me} inTab />;
}
