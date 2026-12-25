import { useCallback } from "react";
import { Pressable, FlatList, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AdBanner } from "@/shared/ads/ad-banner";
import { RewardedCoinsButton } from "@/shared/ads/rewarded-coins-button";
import { CoinChip } from "@/shared/components/coin-chip";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { palette, radius, spacing } from "@/shared/constants/theme";
import { DECOR_CATALOG } from "@/shared/decor/catalog";
import { DAILY_AD_COINS, dailyAdGrant, dailyAdsLeft } from "@/shared/economy/grants";
import { useCoinGrantsQuery } from "@/shared/hooks/use-coin-grants";
import { useCoinBalance } from "@/shared/hooks/use-coin-balance";
import { useNow } from "@/shared/hooks/use-now";

import { buildDecorRow, useBuyDecorMutation } from "../api/use-buy-decor-mutation";
import { useOwnedDecor } from "../api/use-owned-decor";
import { useResetDecorMutation } from "../api/use-reset-decor-mutation";
import { DecorCard } from "../components/decor-card";

export function DecorStoreScreen() {
  const { width } = useWindowDimensions();
  const numColumns = width >= 700 ? 4 : 2;

  const { balance } = useCoinBalance();
  const { all: owned } = useOwnedDecor();
  const buy = useBuyDecorMutation();
  const resetDecor = useResetDecorMutation();

  const { data: grants } = useCoinGrantsQuery();
  const adsLeft = dailyAdsLeft(grants ?? [], useNow(60_000));
  const buildDailyGrant = useCallback(() => dailyAdGrant(grants ?? [], Date.now()), [grants]);

  const ownedCountOf = (id: string) => owned.filter((row) => row.itemId === id).length;

  const buyItem = (itemId: string) => {
    const row = buildDecorRow(itemId, owned);
    if (row) buy.mutate(row);
  };

  return (
    <ScreenContainer>
      <FlatList
        key={numColumns}
        data={DECOR_CATALOG}
        keyExtractor={(def) => def.id}
        numColumns={numColumns}
        columnWrapperStyle={styles.column}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader
              title="Shop"
              subtitle="Finish sessions to earn coins, then make the tank yours."
              canGoBack
              right={<CoinChip />}
            />
            {adsLeft > 0 ? (
              <RewardedCoinsButton amount={DAILY_AD_COINS} buildGrant={buildDailyGrant} />
            ) : null}
            {__DEV__ ? (
              <Pressable
                style={styles.devButton}
                onPress={() => resetDecor.mutate()}
                disabled={resetDecor.isPending}
              >
                <Text style={styles.devButtonText}>DEV: reset decor</Text>
              </Pressable>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <DecorCard
            def={item}
            owned={ownedCountOf(item.id)}
            affordable={balance >= item.price}
            onBuy={() => buyItem(item.id)}
            buying={buy.isPending}
          />
        )}
        contentContainerStyle={styles.listContent}
      />
      <AdBanner aboveHomeBar />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs, paddingBottom: spacing.md },
  devButton: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
  },
  devButtonText: { color: palette.textFaint, fontSize: 11, fontWeight: "600" },
  column: { gap: spacing.sm + 4, marginBottom: spacing.sm + 4 },
  listContent: { paddingBottom: spacing.xl },
});
