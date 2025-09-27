import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Check, ArrowLeft } from "lucide-react-native";
import { useUser } from "@/utils/auth/useUser";
import useTranslationMinutes from "@/utils/useTranslationMinutes";
import { useLocalization } from "@/utils/useLocalization";

const plans = [
  {
    id: "10_minutes",
    name: "10 Minutes",
    descriptionKey: "perfectForShortConversations",
    minutes: 10,
    price: 1.5,
    popular: false,
  },
  {
    id: "20_minutes",
    name: "20 Minutes",
    descriptionKey: "greatForMeetingsAndCalls",
    minutes: 20,
    price: 3.0,
    popular: true,
  },
  {
    id: "30_minutes",
    name: "30 Minutes",
    descriptionKey: "bestValueForExtendedConversations",
    minutes: 30,
    price: 4.5,
    popular: false,
  },
];

export default function PricingScreen() {
  const [loading, setLoading] = useState(null);
  const { data: user, loading: userLoading } = useUser();
  const { minutes } = useTranslationMinutes();
  const { t } = useLocalization();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handlePurchase = async (planId) => {
    if (!user) {
      Alert.alert(t("signInRequired"), t("signInRequiredMessage"), [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("signIn"),
          onPress: () => {
            // Navigate to authentication
            router.replace("/(tabs)");
          },
        },
      ]);
      return;
    }

    setLoading(planId);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product: planId,
          redirectURL: `${process.env.EXPO_PUBLIC_APP_URL}/pricing/success`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create checkout session");
      }

      const { url } = await response.json();
      if (url) {
        // Navigate to the checkout WebView
        router.push({
          pathname: "/checkout-webview",
          params: { checkoutUrl: url },
        });
      }
    } catch (error) {
      console.error("Checkout error:", error);
      Alert.alert(t("error"), t("checkoutError"));
    } finally {
      setLoading(null);
    }
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: "#f8fafc", paddingTop: insets.top }}
    >
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingVertical: 16,
          backgroundColor: "white",
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "#f1f5f9",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <ArrowLeft size={20} color="#64748b" />
        </TouchableOpacity>
        <Text
          style={{
            fontSize: 20,
            fontWeight: "600",
            color: "#1e293b",
          }}
        >
          {t("purchaseMinutes")}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      >
        {/* Current Balance */}
        {user && (
          <View
            style={{
              backgroundColor: "white",
              margin: 20,
              padding: 20,
              borderRadius: 16,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#1e293b",
                marginBottom: 8,
              }}
            >
              {t("currentBalance")}
            </Text>
            <Text
              style={{ fontSize: 32, fontWeight: "bold", color: "#3b82f6" }}
            >
              {minutes} {t("minutes")}
            </Text>
          </View>
        )}

        {/* Header Text */}
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 28,
              fontWeight: "bold",
              color: "#1e293b",
              textAlign: "center",
              marginBottom: 12,
            }}
          >
            {t("chooseYourPlan")}
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#64748b",
              textAlign: "center",
              lineHeight: 24,
            }}
          >
            {t("purchaseMinutesDescription")}
          </Text>
        </View>

        {/* Plans */}
        <View style={{ paddingHorizontal: 20 }}>
          {plans.map((plan) => (
            <View
              key={plan.id}
              style={{
                backgroundColor: "white",
                borderRadius: 16,
                marginBottom: 16,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 4,
                borderWidth: plan.popular ? 2 : 1,
                borderColor: plan.popular ? "#3b82f6" : "#e2e8f0",
                position: "relative",
              }}
            >
              {plan.popular && (
                <View
                  style={{
                    position: "absolute",
                    top: -8,
                    left: "50%",
                    transform: [{ translateX: -50 }],
                    backgroundColor: "#3b82f6",
                    paddingHorizontal: 16,
                    paddingVertical: 4,
                    borderRadius: 12,
                    zIndex: 1,
                  }}
                >
                  <Text
                    style={{ color: "white", fontSize: 12, fontWeight: "600" }}
                  >
                    {t("mostPopular")}
                  </Text>
                </View>
              )}

              <View style={{ padding: 24 }}>
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: "bold",
                    color: "#1e293b",
                    marginBottom: 4,
                  }}
                >
                  {plan.minutes} {t("minutes")}
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    color: "#64748b",
                    marginBottom: 16,
                  }}
                >
                  {t(plan.descriptionKey)}
                </Text>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "baseline",
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 36,
                      fontWeight: "bold",
                      color: "#1e293b",
                    }}
                  >
                    ${plan.price}
                  </Text>
                  <Text
                    style={{
                      fontSize: 16,
                      color: "#64748b",
                      marginLeft: 8,
                    }}
                  >
                    {t("for")} {plan.minutes} {t("minutes")}
                  </Text>
                </View>

                <View style={{ marginBottom: 24 }}>
                  {[
                    `${plan.minutes} ${t("realtimeTranslationMinutes")}`,
                    t("voiceToVoiceTranslation"),
                    t("translationHistorySaved"),
                    t("minutesNeverExpire"),
                  ].map((feature, index) => (
                    <View
                      key={index}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 8,
                      }}
                    >
                      <Check
                        size={16}
                        color="#10b981"
                        style={{ marginRight: 8 }}
                      />
                      <Text style={{ color: "#64748b", fontSize: 14 }}>
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() => handlePurchase(plan.id)}
                  disabled={loading === plan.id || userLoading}
                  style={{
                    backgroundColor: plan.popular ? "#3b82f6" : "#1e293b",
                    paddingVertical: 16,
                    borderRadius: 12,
                    alignItems: "center",
                    opacity: loading === plan.id || userLoading ? 0.7 : 1,
                  }}
                >
                  {loading === plan.id ? (
                    <View
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <ActivityIndicator
                        size="small"
                        color="white"
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={{
                          color: "white",
                          fontSize: 16,
                          fontWeight: "600",
                        }}
                      >
                        {t("processing")}
                      </Text>
                    </View>
                  ) : userLoading ? (
                    <Text
                      style={{
                        color: "white",
                        fontSize: 16,
                        fontWeight: "600",
                      }}
                    >
                      {t("loading")}
                    </Text>
                  ) : !user ? (
                    <Text
                      style={{
                        color: "white",
                        fontSize: 16,
                        fontWeight: "600",
                      }}
                    >
                      {t("signInToPurchase")}
                    </Text>
                  ) : (
                    <Text
                      style={{
                        color: "white",
                        fontSize: 16,
                        fontWeight: "600",
                      }}
                    >
                      {t("buyNow")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Support */}
        <View
          style={{ paddingHorizontal: 20, marginTop: 24, alignItems: "center" }}
        >
          <Text
            style={{
              color: "#64748b",
              fontSize: 14,
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            {t("needHelpChoosing")}
          </Text>
          <Text style={{ color: "#9ca3af", fontSize: 12, textAlign: "center" }}>
            {t("securePaymentNotice")}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
