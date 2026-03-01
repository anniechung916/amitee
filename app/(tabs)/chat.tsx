/**
 * Chat Tab — Colette, your AI stylist bestie
 * Features: SSE streaming · full context injection · persistent history ·
 *           typing indicator · dynamic quick prompts · long-press copy
 */
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ActivityIndicator,
  Alert,
  Clipboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ui/ThemedText";
import { API_BASE_URL, STORAGE_KEYS } from "@/constants/config";
import { useChatStore, type ChatMessage } from "@/store/chatStore";
import { useClosetStore } from "@/store/closetStore";
import { usePlannerStore } from "@/store/plannerStore";

// ─── Context hook ─────────────────────────────────────────────

interface ChatContext {
  wardrobeSnapshot?: string;
  wardrobeCount?: number;
  weather?: object;
  vibeProfile?: object;
  outfitHistory?: string;
}

function useChatContext(): ChatContext {
  const { wardrobeSnapshot, items } = useClosetStore();
  const { weather, plans } = usePlannerStore();
  const [vibeProfile, setVibeProfile] = useState<object | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.VIBE_PROFILE)
      .then((val) => { if (val) setVibeProfile(JSON.parse(val)); })
      .catch(() => {});
  }, []);

  const outfitHistory = useMemo(() => {
    const recent = Object.values(plans)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7);
    if (recent.length === 0) return undefined;
    return recent
      .map(
        (p) =>
          `${p.date} (${p.occasion}): ${p.outfitName}${p.worn ? " ✓" : ""}`
      )
      .join("\n");
  }, [plans]);

  return {
    wardrobeSnapshot: wardrobeSnapshot || undefined,
    wardrobeCount: items.length || undefined,
    weather: weather || undefined,
    vibeProfile: vibeProfile || undefined,
    outfitHistory,
  };
}

// ─── Typing Indicator ─────────────────────────────────────────

function TypingIndicator() {
  const { colors, spacing, borderRadius } = useTheme();

  const d1 = useSharedValue(0);
  const d2 = useSharedValue(0);
  const d3 = useSharedValue(0);

  useEffect(() => {
    const bounce = (sv: typeof d1, delay: number) => {
      sv.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withSpring(-5, { damping: 6, stiffness: 400 }),
            withSpring(0, { damping: 6, stiffness: 400 })
          ),
          -1,
          false
        )
      );
    };
    bounce(d1, 0);
    bounce(d2, 160);
    bounce(d3, 320);
  }, []);

  const a1 = useAnimatedStyle(() => ({ transform: [{ translateY: d1.value }] }));
  const a2 = useAnimatedStyle(() => ({ transform: [{ translateY: d2.value }] }));
  const a3 = useAnimatedStyle(() => ({ transform: [{ translateY: d3.value }] }));

  const dot = {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.textTertiary,
  } as const;

  return (
    <View style={{ paddingHorizontal: spacing[4], paddingBottom: spacing[2] }}>
      <View
        style={{
          alignSelf: "flex-start",
          backgroundColor: colors.bubbleAssistant,
          borderRadius: borderRadius["2xl"],
          borderBottomLeftRadius: borderRadius.sm,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          height: 44,
        }}
      >
        <Animated.View style={[dot, a1]} />
        <Animated.View style={[dot, a2]} />
        <Animated.View style={[dot, a3]} />
      </View>
    </View>
  );
}

// ─── Message Text (basic markdown: **bold**) ──────────────────

interface MsgTextProps {
  text: string;
  streaming?: boolean;
  textColor: string;
  accentColor: string;
  fontFamily: string;
  fontSize: number;
}

function MsgText({
  text,
  streaming,
  textColor,
  accentColor,
  fontFamily,
  fontSize,
}: MsgTextProps) {
  const parts: { t: string; bold: boolean }[] = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ t: text.slice(lastIndex, match.index), bold: false });
    }
    parts.push({ t: match[1], bold: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ t: text.slice(lastIndex), bold: false });
  }

  return (
    <Text
      style={{
        fontFamily,
        fontSize,
        color: textColor,
        lineHeight: fontSize * 1.55,
      }}
    >
      {parts.map((p, i) =>
        p.bold ? (
          <Text key={i} style={{ fontWeight: "700" }}>
            {p.t}
          </Text>
        ) : (
          <Text key={i}>{p.t}</Text>
        )
      )}
      {streaming && <Text style={{ color: accentColor }}>▌</Text>}
    </Text>
  );
}

// ─── Message Bubble ───────────────────────────────────────────

function MessageBubble({ message }: { message: ChatMessage }) {
  const theme = useTheme();
  const { colors, spacing, borderRadius, typography } = theme;
  const isUser = message.role === "user";

  const handleLongPress = () => {
    if (!message.content) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Clipboard.setString(message.content);
  };

  return (
    <View
      style={{
        alignSelf: isUser ? "flex-end" : "flex-start",
        maxWidth: "84%",
        marginHorizontal: spacing[4],
        marginBottom: spacing[2],
      }}
    >
      <Pressable onLongPress={handleLongPress} delayLongPress={450}>
        <View
          style={{
            backgroundColor: isUser
              ? colors.bubbleUser
              : colors.bubbleAssistant,
            borderRadius: borderRadius["2xl"],
            borderBottomRightRadius: isUser
              ? borderRadius.sm
              : borderRadius["2xl"],
            borderBottomLeftRadius: isUser
              ? borderRadius["2xl"]
              : borderRadius.sm,
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[3],
            ...(theme.shadows.sm as object),
            borderWidth: isUser ? 0 : 1,
            borderColor: isUser ? "transparent" : colors.border,
          }}
        >
          <MsgText
            text={message.content}
            streaming={message.streaming}
            textColor={isUser ? colors.bubbleUserText : colors.bubbleAssistantText}
            accentColor={colors.accent}
            fontFamily={typography.bodyFont}
            fontSize={typography.size.base}
          />
        </View>
      </Pressable>
    </View>
  );
}

// ─── Quick Prompts ────────────────────────────────────────────

const STATIC_PROMPTS = [
  "What should I wear today? 🌤️",
  "What's trending this week? ✨",
  "Find gaps in my wardrobe 🔍",
  "Style advice for tonight 💕",
];

function QuickPrompts({
  context,
  onSelect,
}: {
  context: ChatContext;
  onSelect: (p: string) => void;
}) {
  const { colors, spacing, borderRadius } = useTheme();
  const [prompts, setPrompts] = useState<string[]>(STATIC_PROMPTS);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/chat/suggest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.suggestions) && d.suggestions.length > 0) {
          setPrompts(d.suggestions);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={prompts}
      keyExtractor={(item) => item}
      contentContainerStyle={{
        paddingHorizontal: spacing[4],
        gap: spacing[2],
        paddingBottom: spacing[2],
      }}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onSelect(item)}
          style={{
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[2],
            borderRadius: borderRadius.full,
            backgroundColor: colors.surface,
            borderWidth: 1.5,
            borderColor: colors.accent,
          }}
        >
          <ThemedText
            variant="tag"
            color={colors.accent}
            style={{ fontSize: 13 }}
          >
            {item}
          </ThemedText>
        </Pressable>
      )}
    />
  );
}

// ─── Main Screen ──────────────────────────────────────────────

export default function ChatScreen() {
  const theme = useTheme();
  const { colors, spacing, borderRadius, typography, decorative } = theme;

  const {
    messages,
    isLoaded,
    loadMessages,
    addMessage,
    updateMessage,
    finalizeMessage,
    clearMessages,
  } = useChatStore();

  const context = useChatContext();

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTyping, setShowTyping] = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const streamingIdRef = useRef("");
  const accRef = useRef("");

  // Load persisted history on mount
  useEffect(() => {
    if (!isLoaded) loadMessages();
  }, [isLoaded]);

  const scrollToBottom = useCallback((animated = true) => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated });
    }, 60);
  }, []);

  // Scroll when messages array length changes (new message added)
  const prevLengthRef = useRef(0);
  useEffect(() => {
    if (messages.length !== prevLengthRef.current) {
      prevLengthRef.current = messages.length;
      scrollToBottom();
    }
  }, [messages.length]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const trimmed = text.trim();
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      const asstId = `a_${Date.now() + 1}`;
      const asstMsg: ChatMessage = {
        id: asstId,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        streaming: true,
      };

      setInput("");
      setIsStreaming(true);
      setShowTyping(true);
      streamingIdRef.current = asstId;
      accRef.current = "";

      await addMessage(userMsg);
      await addMessage(asstMsg);
      scrollToBottom();

      // Build history for API: last 20 non-empty messages
      const history = messages
        .filter((m) => m.id !== "colette_welcome" && m.content.trim())
        .slice(-19)
        .map((m) => ({ role: m.role, content: m.content }));
      history.push({ role: "user" as const, content: trimmed });

      try {
        const resp = await fetch(`${API_BASE_URL}/api/chat/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, context }),
        });

        if (!resp.body) throw new Error("No stream body");

        const reader = resp.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        let firstChunk = true;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6);
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.type === "text_delta" && parsed.text) {
                if (firstChunk) {
                  setShowTyping(false);
                  firstChunk = false;
                }
                accRef.current += parsed.text;
                updateMessage(asstId, {
                  content: accRef.current,
                  streaming: true,
                });
                // Scroll during streaming (throttled by RN batching)
                if (accRef.current.length % 80 === 0) scrollToBottom(false);
              }
            } catch {}
          }
        }
      } catch {
        accRef.current =
          "Oops, something went sideways! 😅 Check your connection and try again? 💕";
      } finally {
        setIsStreaming(false);
        setShowTyping(false);
        streamingIdRef.current = "";
        await finalizeMessage(asstId, {
          content:
            accRef.current ||
            "Hmm, I didn't get a response. Let's try that again? 💕",
          streaming: false,
        });
        scrollToBottom();
      }
    },
    [isStreaming, messages, context, addMessage, updateMessage, finalizeMessage]
  );

  const handleClear = () => {
    Alert.alert("Clear Chat", "Start a fresh conversation with Colette?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          clearMessages();
        },
      },
    ]);
  };

  // Show quick prompts when only the welcome message is present
  const showQuickPrompts =
    messages.filter((m) => m.id !== "colette_welcome").length === 0 &&
    !isStreaming;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        {/* ── Header ────────────────────────────────────────── */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[3],
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          {/* Avatar */}
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: borderRadius.full,
              backgroundColor: colors.accentLight,
              alignItems: "center",
              justifyContent: "center",
              marginRight: spacing[3],
              ...(theme.shadows.sm as object),
            }}
          >
            <Text style={{ fontSize: 24 }}>{decorative.sparkleEmoji}</Text>
          </View>

          {/* Name + status */}
          <View style={{ flex: 1 }}>
            <ThemedText variant="h3">Colette</ThemedText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: isStreaming ? colors.accent : colors.success,
                }}
              />
              <ThemedText variant="caption" color={colors.textTertiary}>
                {isStreaming ? "typing..." : "always here for you"}
              </ThemedText>
            </View>
          </View>

          {/* Clear button */}
          <Pressable
            onPress={handleClear}
            style={{
              padding: spacing[2],
              borderRadius: borderRadius.md,
              opacity: messages.length <= 1 ? 0.3 : 1,
            }}
            disabled={messages.length <= 1}
          >
            <Text style={{ fontSize: 18, color: colors.textTertiary }}>🗑️</Text>
          </Pressable>
        </View>

        {/* ── Message list ──────────────────────────────────── */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          extraData={messages}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: spacing[4],
            paddingBottom: spacing[2],
          }}
          renderItem={({ item }) => (
            <Animated.View entering={FadeIn.duration(200)}>
              <MessageBubble message={item} />
            </Animated.View>
          )}
          onContentSizeChange={() => {
            if (isStreaming) scrollToBottom(false);
          }}
          ListFooterComponent={
            showTyping ? (
              <Animated.View entering={FadeIn.duration(150)}>
                <TypingIndicator />
              </Animated.View>
            ) : null
          }
        />

        {/* ── Quick prompts (fresh conversation) ───────────── */}
        {showQuickPrompts && (
          <Animated.View entering={FadeIn.duration(300)}>
            <QuickPrompts context={context} onSelect={sendMessage} />
          </Animated.View>
        )}

        {/* ── Input bar ─────────────────────────────────────── */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: spacing[2],
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[3],
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <TextInput
            style={{
              flex: 1,
              minHeight: 44,
              maxHeight: 120,
              backgroundColor: colors.inputBackground,
              borderWidth: 1.5,
              borderColor: isStreaming ? colors.accentLight : colors.inputBorder,
              borderRadius: borderRadius["2xl"],
              paddingHorizontal: spacing[4],
              paddingVertical: spacing[3],
              fontFamily: typography.bodyFont,
              fontSize: typography.size.base,
              color: colors.textPrimary,
            }}
            placeholder={
              isStreaming
                ? "Colette is thinking..."
                : "Ask Colette anything..."
            }
            placeholderTextColor={colors.inputPlaceholder}
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => {
              if (!isStreaming) sendMessage(input);
            }}
            blurOnSubmit={false}
            editable={!isStreaming}
          />

          <Pressable
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || isStreaming}
            style={{
              width: 44,
              height: 44,
              borderRadius: borderRadius.full,
              backgroundColor:
                input.trim() && !isStreaming
                  ? colors.accent
                  : colors.buttonDisabled,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isStreaming ? (
              <ActivityIndicator
                color={colors.buttonPrimaryText}
                size="small"
              />
            ) : (
              <Text
                style={{
                  fontSize: 20,
                  color: colors.buttonPrimaryText,
                  fontWeight: "700",
                  lineHeight: 24,
                }}
              >
                ↑
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
