import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { cn } from "@/lib/utils";

interface TextProps extends RNTextProps {
  variant?: "default" | "title" | "subtitle" | "caption";
}

const variantStyles = {
  default: "font-body text-[17px] leading-[22px] text-foreground",
  title: "font-heavy text-[28px] leading-[34px] text-foreground",
  subtitle: "font-strong text-[17px] leading-[22px] text-foreground",
  caption: "font-body text-[13px] leading-[18px] text-muted-foreground",
};

export function Text({ variant = "default", className, ...props }: TextProps) {
  return <RNText className={cn(variantStyles[variant], className)} {...props} />;
}
