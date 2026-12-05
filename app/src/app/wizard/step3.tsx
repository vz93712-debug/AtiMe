import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  X,
  Sunrise,
  Sun,
  Moon,
  LayoutGrid,
  GripVertical,
  ChevronUp,
  ChevronDown,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useThemeStore } from "../../store/themeStore";
import { useWizardStore } from "../../store/wizardStore";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const ZONES = [
  { id: "MORNING", label: "УТРО", icon: Sunrise },
  { id: "AFTERNOON", label: "ДЕНЬ", icon: Sun },
  { id: "EVENING", label: "ВЕЧЕР", icon: Moon },
  { id: "ANYTIME", label: "ЛЮБОЕ ВРЕМЯ", icon: LayoutGrid },
];

const AnimatedTechSpark = ({
  color,
  sparkAnim,
}: {
  color: string;
  sparkAnim: Animated.Value;
}) => {
  const mainRayScale = sparkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });
  const diagRayScale = sparkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });
  const rotate = sparkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["-45deg", "90deg"],
  });
  const coreScale = sparkAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1.5, 1],
  });

  return (
    <Animated.View style={[styles.sparkContainer, { transform: [{ rotate }] }]}>
      <Animated.View
        style={[
          styles.sparkRay,
          {
            width: 30,
            height: 1,
            backgroundColor: color,
            transform: [{ rotate: "45deg" }, { scaleX: diagRayScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkRay,
          {
            width: 30,
            height: 1,
            backgroundColor: color,
            transform: [{ rotate: "-45deg" }, { scaleX: diagRayScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkRay,
          {
            width: 40,
            height: 2,
            backgroundColor: color,
            transform: [{ scaleX: mainRayScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkRay,
          {
            width: 2,
            height: 40,
            backgroundColor: color,
            transform: [{ scaleY: mainRayScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkCore,
          { shadowColor: color, transform: [{ scale: coreScale }] },
        ]}
      />
    </Animated.View>
  );
};

export default function WizardStep3Screen() {
  const theme = useThemeStore((s) => s.getActiveTheme());
  const router = useRouter();

  // Достаем только то, что нужно для UI
  const { title, date, scheduleType, setField, resetWizard } = useWizardStore();

  const [hours, setHours] = useState(12);
  const [minutes, setMinutes] = useState(0);

  const pan = useRef(new Animated.ValueXY()).current;
  const scale = useRef(new Animated.Value(1)).current;
  const zoneFlashAnim = useRef(new Animated.Value(0)).current;
  const sparkAnim = useRef(new Animated.Value(0)).current;

  const zoneRefs = useRef<any>({});
  const zoneCoords = useRef<any>({});
  const [isSuccess, setIsSuccess] = useState(false);
  const [flashZone, setFlashZone] = useState<string | null>(null);

  const displayDate = date
    ? date
        .toLocaleDateString("ru-RU", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
        .toUpperCase()
    : "СЕГОДНЯ";

  useEffect(() => {
    if (scheduleType === "zone") {
      setTimeout(() => {
        ZONES.forEach((zone) => {
          zoneRefs.current[zone.id]?.measure(
            (
              x: number,
              y: number,
              width: number,
              height: number,
              pageX: number,
              pageY: number,
            ) => {
              zoneCoords.current[zone.id] = {
                pageY,
                height,
                bottom: pageY + height,
              };
            },
          );
        });
      }, 300);
    }
  }, [scheduleType]);

  const changeTime = (t: "h" | "m", dir: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (t === "h") setHours((prev) => (prev + dir + 24) % 24);
    if (t === "m") setMinutes((prev) => (prev + dir * 5 + 60) % 60);
  };

  const handleConfirmExactTime = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const timeString = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
    setField("exactTime", timeString); // Сохраняем в стор
    router.push("/wizard/final"); // ПЕРЕХОДИМ НА ЭКРАН МАТРИЦЫ
  };

  const cardRotate = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-8deg", "0deg", "8deg"],
    extrapolate: "clamp",
  });
  const shadowOpacity = scale.interpolate({
    inputRange: [1, 1.08],
    outputRange: [0.15, 0.4],
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        if (isSuccess) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        pan.setOffset({ x: (pan.x as any)._value, y: (pan.y as any)._value });
        pan.setValue({ x: 0, y: 0 });
        Animated.spring(scale, {
          toValue: 1.08,
          friction: 4,
          useNativeDriver: false,
        }).start();
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (e, gesture) => {
        if (isSuccess) return;
        pan.flattenOffset();
        const dropY = gesture.moveY;
        let selectedZone = null;
        for (const zoneId in zoneCoords.current) {
          const coords = zoneCoords.current[zoneId];
          if (dropY > coords.pageY - 10 && dropY < coords.bottom + 10) {
            selectedZone = zoneId;
            break;
          }
        }

        if (selectedZone) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setIsSuccess(true);
          setFlashZone(selectedZone);
          Animated.sequence([
            Animated.parallel([
              Animated.spring(scale, {
                toValue: 1.15,
                friction: 5,
                useNativeDriver: false,
              }),
              Animated.timing(sparkAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: false,
              }),
            ]),
            Animated.parallel([
              Animated.timing(scale, {
                toValue: 0,
                duration: 300,
                useNativeDriver: false,
              }),
              Animated.timing(sparkAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: false,
              }),
              Animated.sequence([
                Animated.timing(zoneFlashAnim, {
                  toValue: 0.8,
                  duration: 100,
                  useNativeDriver: false,
                }),
                Animated.timing(zoneFlashAnim, {
                  toValue: 0,
                  duration: 400,
                  useNativeDriver: false,
                }),
              ]),
            ]),
          ]).start(() => {
            // Просто сохраняем зону в стор и переходим на финал!
            setField("timeZone", selectedZone as any);
            router.push("/wizard/final"); // ПЕРЕХОДИМ НА ЭКРАН МАТРИЦЫ
          });
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Animated.parallel([
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              tension: 40,
              friction: 5,
              useNativeDriver: false,
            }),
            Animated.spring(scale, {
              toValue: 1,
              friction: 4,
              useNativeDriver: false,
            }),
          ]).start();
        }
      },
    }),
  ).current;

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={theme.colors.textPure} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.textPure }]}>
          {scheduleType === "exact"
            ? "STEP 3/3 // EXACT TIME"
            : "STEP 3/3 // ZONE DROP"}
        </Text>
        <TouchableOpacity
          onPress={() => {
            resetWizard();
            router.navigate("/(tabs)");
          }}
          style={styles.iconBtn}
        >
          <X size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={[styles.dateSub, { color: theme.colors.textSecondary }]}>
          {displayDate}
        </Text>

        {scheduleType === "exact" ? (
          <View style={styles.exactTimeContainer}>
            <View style={styles.timeSection}>
              <View style={styles.timeColumn}>
                <TouchableOpacity
                  onPress={() => changeTime("h", 1)}
                  style={styles.timeControlBtn}
                >
                  <ChevronUp size={32} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <Text
                  style={[styles.timeDigits, { color: theme.colors.textPure }]}
                >
                  {hours.toString().padStart(2, "0")}
                </Text>
                <TouchableOpacity
                  onPress={() => changeTime("h", -1)}
                  style={styles.timeControlBtn}
                >
                  <ChevronDown size={32} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text
                style={[
                  styles.timeColon,
                  { color: theme.colors.textSecondary },
                ]}
              >
                :
              </Text>
              <View style={styles.timeColumn}>
                <TouchableOpacity
                  onPress={() => changeTime("m", 1)}
                  style={styles.timeControlBtn}
                >
                  <ChevronUp size={32} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <Text
                  style={[styles.timeDigits, { color: theme.colors.textPure }]}
                >
                  {minutes.toString().padStart(2, "0")}
                </Text>
                <TouchableOpacity
                  onPress={() => changeTime("m", -1)}
                  style={styles.timeControlBtn}
                >
                  <ChevronDown size={32} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.mainBtn,
                { backgroundColor: theme.colors.accentPrimary },
              ]}
              onPress={handleConfirmExactTime}
            >
              <Text style={[styles.mainBtnText, { color: "#141218" }]}>
                ПОДТВЕРДИТЬ ВРЕМЯ
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.zonesContainer}>
            {ZONES.map((zone) => (
              <View
                key={zone.id}
                ref={(el) => {
                  if (el) zoneRefs.current[zone.id] = el;
                }}
                style={[
                  styles.dropZone,
                  { borderColor: theme.colors.borderMain },
                ]}
              >
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      backgroundColor: theme.colors.accentPrimary,
                      opacity: flashZone === zone.id ? zoneFlashAnim : 0,
                      borderRadius: 16,
                    },
                  ]}
                />
                <zone.icon
                  size={24}
                  color={theme.colors.textSecondary}
                  style={{ marginBottom: 8 }}
                />
                <Text
                  style={[
                    styles.zoneLabel,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {zone.label}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {scheduleType === "zone" && (
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.draggableTask,
            isSuccess && styles.draggableTaskSuccess,
            {
              backgroundColor: isSuccess
                ? "transparent"
                : theme.colors.surfaceCard,
              borderColor: isSuccess ? "transparent" : theme.colors.borderLight,
              shadowOpacity: isSuccess ? 0 : shadowOpacity,
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { scale: scale },
                { rotate: isSuccess ? "0deg" : cardRotate },
              ],
            },
          ]}
        >
          {isSuccess ? (
            <AnimatedTechSpark
              color={theme.colors.accentPrimary}
              sparkAnim={sparkAnim}
            />
          ) : (
            <>
              <Text
                style={[styles.draggableText, { color: theme.colors.textPure }]}
                numberOfLines={1}
              >
                {title || "UNIDENTIFIED TASK"}
              </Text>
              <GripVertical size={18} color={theme.colors.textSecondary} />
            </>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  iconBtn: { padding: 4 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  dateSub: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: "monospace",
    textAlign: "center",
    marginBottom: 24,
    textTransform: "uppercase",
  },
  exactTimeContainer: { flex: 1, justifyContent: "center", paddingBottom: 60 },
  timeSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 60,
  },
  timeColumn: { alignItems: "center" },
  timeControlBtn: { padding: 20 },
  timeDigits: {
    fontSize: 72,
    fontWeight: "bold",
    fontFamily: "monospace",
    marginVertical: 10,
  },
  timeColon: {
    fontSize: 60,
    fontWeight: "bold",
    fontFamily: "monospace",
    marginHorizontal: 16,
    paddingBottom: 10,
  },
  mainBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  mainBtnText: { fontSize: 13, fontWeight: "bold", letterSpacing: 1 },
  zonesContainer: { flex: 1, gap: 12, paddingBottom: 100 },
  dropZone: {
    flex: 1,
    maxHeight: 100,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  zoneLabel: { fontSize: 10, fontWeight: "bold", letterSpacing: 2 },
  draggableTask: {
    position: "absolute",
    bottom: 50,
    alignSelf: "center",
    width: "80%",
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 20,
    paddingRight: 16,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 10,
  },
  draggableTaskSuccess: {
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 0,
    paddingRight: 0,
    borderWidth: 0,
  },
  draggableText: { fontSize: 13, fontWeight: "500", flex: 1, paddingRight: 12 },
  sparkContainer: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  sparkRay: {
    position: "absolute",
    borderRadius: 2,
    elevation: 5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  sparkCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffffff",
    elevation: 10,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
  },
});
