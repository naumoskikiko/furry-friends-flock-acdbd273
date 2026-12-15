import { Image } from "expo-image";
import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { Avatar } from "@/components/Avatar";
import { PetTag } from "@/components/PetTag";
import { Text } from "@/components/ui/Text";
import { getPerson, getPet, timeAgo, type Post } from "@/lib/feed-data";
import { impact, tick } from "@/lib/haptics";
import { tempo } from "@/lib/motion";
import { setLiked, useSocial } from "@/lib/social";
import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

const DOUBLE_TAP_MS = 280;

export function PostCard({ post }: { post: Post }) {
  const colors = useThemeColors();
  const { liked } = useSocial();
  const isLiked = liked.includes(post.id);
  const author = getPerson(post.authorId);
  const pet = getPet(post.petId);
  const lastTap = useRef(0);
  const heartScale = useSharedValue(1);
  const burst = useSharedValue(0);

  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.6 + burst.value * 0.4 }],
  }));

  const bounce = () => {
    heartScale.value = withSequence(
      withSpring(1.25, { dampingRatio: 1, duration: 140 }),
      withSpring(1, { dampingRatio: 0.8, duration: tempo.press }),
    );
  };

  const onHeart = () => {
    setLiked(post.id, !isLiked);
    tick();
    bounce();
  };

  // A second tap on the photo within a moment hearts it, as people expect from a photo feed.
  const onPhotoPress = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      setLiked(post.id, true);
      impact();
      bounce();
      burst.value = withSequence(
        withSpring(1, { dampingRatio: 0.8, duration: tempo.press }),
        withDelay(360, withTiming(0, { duration: 180 })),
      );
      return;
    }
    lastTap.current = now;
  };

  if (!author) return null;
  const likes = post.likes + (isLiked ? 1 : 0);

  return (
    <View className="pb-group">
      <Link href={{ pathname: "/user/[id]", params: { id: author.id } }} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${author.fullName}'s profile`}
          className="min-h-[56px] flex-row items-center gap-item px-margin active:opacity-70"
        >
          <Avatar name={author.fullName} size={40} />
          <View className="flex-1">
            <Text className="font-strong text-[15px] leading-[20px]">{author.fullName}</Text>
            <Text variant="caption">{post.location}</Text>
          </View>
          <Text variant="caption">{timeAgo(post.minutesAgo)}</Text>
        </Pressable>
      </Link>

      <Pressable
        onPress={onPhotoPress}
        accessibilityLabel={pet ? `Photo of ${pet.name}. Tap twice quickly to like.` : "Photo. Tap twice quickly to like."}
      >
        <Image
          source={post.photo}
          contentFit="cover"
          transition={200}
          style={{ width: "100%", aspectRatio: post.aspect, borderColor: colors.border, borderTopWidth: hairline, borderBottomWidth: hairline }}
        />
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" }, burstStyle]}
        >
          <SymbolView {...symbolProps("heart.fill")} size={96} tintColor={colors.background} />
        </Animated.View>
      </Pressable>

      <View className="flex-row items-center justify-between pl-stack pr-margin">
        <Pressable
          onPress={onHeart}
          accessibilityRole="button"
          accessibilityState={{ selected: isLiked }}
          accessibilityLabel={isLiked ? "Unlike" : "Like"}
          className="min-h-[48px] min-w-[48px] flex-row items-center gap-stack px-item active:opacity-70"
        >
          <Animated.View style={heartStyle}>
            <SymbolView
              {...symbolProps(isLiked ? "heart.fill" : "heart")}
              size={26}
              tintColor={isLiked ? colors.primary : colors.foreground}
            />
          </Animated.View>
          <Text className="font-strong text-[15px] leading-[20px]" style={{ fontVariant: ["tabular-nums"] }}>
            {likes}
          </Text>
        </Pressable>
        {pet ? <PetTag name={pet.name} /> : null}
      </View>

      {post.caption ? <Text className="px-margin text-[15px] leading-[21px]">{post.caption}</Text> : null}
    </View>
  );
}
