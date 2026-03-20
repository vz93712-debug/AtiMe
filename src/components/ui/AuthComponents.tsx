import React, { useState } from "react";
import {
  TextInput,
  TouchableOpacity,
  Text,
  View,
  ActivityIndicator,
  StyleSheet,
  TextInputProps,
} from "react-native";
import { useThemeStore } from "../../store/themeStore";

// 1. Кастомный инпут
interface AuthInputProps extends TextInputProps {
  placeholder: string;
}

export const AuthInput = ({ placeholder, ...props }: AuthInputProps) => {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const [isFocused, setIsFocused] = useState(false);

  return (
    <TextInput
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textSecondary}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={[
        styles.input,
        {
          backgroundColor: theme.colors.surfaceCard,
          borderColor: isFocused
            ? theme.colors.accentPrimary
            : theme.colors.borderMain,
          color: theme.colors.textPure,
        },
      ]}
      {...props}
    />
  );
};

// 2. Главная акцентная кнопка (Try as Guest)
interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const PrimaryButton = ({
  title,
  onPress,
  icon,
  isLoading,
}: PrimaryButtonProps) => {
  const theme = useThemeStore((s) => s.getActiveTheme());

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isLoading}
      style={[
        styles.primaryBtn,
        { backgroundColor: theme.colors.accentPrimary },
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={theme.colors.textOnAccent} />
      ) : (
        <>
          <Text
            style={[
              styles.primaryBtnText,
              { color: theme.colors.textOnAccent },
            ]}
          >
            {title}
          </Text>
          {icon && <View style={{ marginLeft: 8 }}>{icon}</View>}
        </>
      )}
    </TouchableOpacity>
  );
};

// 3. Второстепенная кнопка (Outline) для Email и Google
interface OutlineButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const OutlineButton = ({
  title,
  onPress,
  icon,
  isLoading,
}: OutlineButtonProps) => {
  const theme = useThemeStore((s) => s.getActiveTheme());

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isLoading}
      style={[
        styles.outlineBtn,
        {
          borderColor: theme.colors.borderMain,
          backgroundColor: theme.colors.background,
        },
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={theme.colors.textPure} />
      ) : (
        <>
          {icon && <View style={{ marginRight: 12 }}>{icon}</View>}
          <Text
            style={[styles.outlineBtnText, { color: theme.colors.textPure }]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  input: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    marginBottom: 16,
  },
  primaryBtn: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "500",
  },
  outlineBtn: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
