import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl, Dimensions, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../src/services/api';

const { width } = Dimensions.get('window');

interface LeaderItem {
  id: string;
  name: string;
  avatar_seed: string;
  xp: number;
  is_me: boolean;
  type: 'user' | 'group';
}

export default function LeaderboardScreen() {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [mode, setMode] = useState<'users' | 'groups'>('users');
  const [filterMyGroups, setFilterMyGroups] = useState(false);

  const [leaders, setLeaders] = useState<LeaderItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadLeaderboard = async () => {
    const data = await api.getLeaderboard(period, mode, filterMyGroups);
    setLeaders(data || []);
  };

  useFocusEffect(
    useCallback(() => {
      loadLeaderboard();
    }, [period, mode, filterMyGroups])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboard();
    setRefreshing(false);
  };

  const renderPodium = () => {
    if (leaders.length === 0) return null;
    const [first, second, third] = leaders;

    const avatarStyle = mode === 'users' ? styles.avatarRound : styles.avatarSquare;
    const avatarUrl = (seed: string) =>
      mode === 'users'
        ? `https://api.dicebear.com/9.x/notionists/png?seed=${seed}`
        : `https://api.dicebear.com/9.x/shapes/png?seed=${seed}`;

    return (
      <View style={styles.podiumContainer}>
        {second && (
          <View style={[styles.podiumItem, { marginTop: 40 }]}>
            <Image source={{ uri: avatarUrl(second.avatar_seed) }} style={avatarStyle} />
            <View style={[styles.podiumBar, { height: 80, backgroundColor: '#94A3B8' }]}>
              <Text style={styles.podiumRank}>2</Text>
            </View>
            <Text style={styles.podiumName} numberOfLines={1}>
              {second.name}
            </Text>
            <Text style={styles.podiumXp}>{second.xp} XP</Text>
          </View>
        )}

        {first && (
          <View style={[styles.podiumItem, { zIndex: 10 }]}>
            <View style={{ position: 'absolute', top: -30 }}>
              <Ionicons name="trophy" size={32} color="#F59E0B" />
            </View>
            <Image source={{ uri: avatarUrl(first.avatar_seed) }} style={[avatarStyle, { width: 80, height: 80, borderColor: '#F59E0B' }]} />
            <View style={[styles.podiumBar, { height: 110, backgroundColor: '#F59E0B' }]}>
              <Text style={styles.podiumRank}>1</Text>
            </View>
            <Text style={styles.podiumName} numberOfLines={1}>
              {first.name}
            </Text>
            <Text style={styles.podiumXp}>{first.xp} XP</Text>
          </View>
        )}

        {third && (
          <View style={[styles.podiumItem, { marginTop: 50 }]}>
            <Image source={{ uri: avatarUrl(third.avatar_seed) }} style={avatarStyle} />
            <View style={[styles.podiumBar, { height: 60, backgroundColor: '#B45309' }]}>
              <Text style={styles.podiumRank}>3</Text>
            </View>
            <Text style={styles.podiumName} numberOfLines={1}>
              {third.name}
            </Text>
            <Text style={styles.podiumXp}>{third.xp} XP</Text>
          </View>
        )}
      </View>
    );
  };

  const renderItem = ({ item, index }: { item: LeaderItem; index: number }) => {
    if (index < 3) return null;
    const avatarUrl =
      mode === 'users'
        ? `https://api.dicebear.com/9.x/notionists/png?seed=${item.avatar_seed}`
        : `https://api.dicebear.com/9.x/shapes/png?seed=${item.avatar_seed}`;

    return (
      <View style={[styles.row, item.is_me && styles.myRow]}>
        <Text style={styles.rankText}>{index + 1}</Text>
        <Image source={{ uri: avatarUrl }} style={[styles.listAvatar, mode === 'groups' && { borderRadius: 8 }]} />
        <Text style={[styles.rowName, item.is_me && { color: '#38BDF8' }]}>{item.name}</Text>
        <Text style={styles.rowXp}>{item.xp} XP</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Leaderboard</Text>
        <View style={styles.modeSwitch}>
          <TouchableOpacity style={[styles.modeBtn, mode === 'users' && styles.modeBtnActive]} onPress={() => setMode('users')}>
            <Text style={[styles.modeText, mode === 'users' && { color: 'white' }]}>Users</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeBtn, mode === 'groups' && styles.modeBtnActive]} onPress={() => setMode('groups')}>
            <Text style={[styles.modeText, mode === 'groups' && { color: 'white' }]}>Groups</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity style={[styles.tab, period === 'today' && styles.activeTab]} onPress={() => setPeriod('today')}>
          <Text style={[styles.tabText, period === 'today' && styles.activeTabText]}>Today</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, period === 'week' && styles.activeTab]} onPress={() => setPeriod('week')}>
          <Text style={[styles.tabText, period === 'week' && styles.activeTabText]}>Week</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, period === 'month' && styles.activeTab]} onPress={() => setPeriod('month')}>
          <Text style={[styles.tabText, period === 'month' && styles.activeTabText]}>Month</Text>
        </TouchableOpacity>
      </View>

      {mode === 'users' && (
        <View style={styles.filterContainer}>
          <Text style={styles.filterText}>Only my groups</Text>
          <Switch
            value={filterMyGroups}
            onValueChange={setFilterMyGroups}
            trackColor={{ false: '#334155', true: '#38BDF8' }}
            thumbColor="white"
          />
        </View>
      )}

      <FlatList
        data={leaders}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderPodium}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#38BDF8" />}
        ListEmptyComponent={<Text style={styles.emptyText}>Empty for now... Nobody has studied yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', paddingTop: 50, paddingHorizontal: 20 },
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: 'white', fontSize: 28, fontWeight: 'bold' },
  modeSwitch: { flexDirection: 'row', backgroundColor: '#1E293B', borderRadius: 12, padding: 4 },
  modeBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#38BDF8' },
  modeText: { color: '#94A3B8', fontWeight: 'bold', fontSize: 14 },

  tabsContainer: { flexDirection: 'row', backgroundColor: '#1E293B', borderRadius: 12, padding: 4, marginBottom: 15 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: '#38BDF8' },
  tabText: { color: '#64748B', fontWeight: 'bold', fontSize: 13 },
  activeTabText: { color: 'white' },

  filterContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 20, gap: 10 },
  filterText: { color: '#94A3B8', fontSize: 14 },

  podiumContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginBottom: 30, marginTop: 50, height: 200, gap: 15 },
  podiumItem: { alignItems: 'center', width: width * 0.25 },
  podiumBar: { width: '100%', borderTopLeftRadius: 8, borderTopRightRadius: 8, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 10 },
  podiumRank: { color: 'rgba(255,255,255,0.5)', fontSize: 40, fontWeight: 'bold' },
  podiumName: { color: 'white', fontWeight: 'bold', marginTop: 8, fontSize: 12 },
  podiumXp: { color: '#38BDF8', fontSize: 10, fontWeight: 'bold' },

  avatarRound: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: '#1E293B', backgroundColor: '#0F172A', marginBottom: -10, zIndex: 2 },
  avatarSquare: { width: 60, height: 60, borderRadius: 12, borderWidth: 3, borderColor: '#1E293B', backgroundColor: '#0F172A', marginBottom: -10, zIndex: 2 },

  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 16, marginBottom: 10 },
  myRow: { borderWidth: 1, borderColor: '#38BDF8' },
  rankText: { color: '#64748B', fontWeight: 'bold', width: 30, fontSize: 16 },
  listAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 15, backgroundColor: '#0F172A' },
  rowName: { flex: 1, color: 'white', fontWeight: 'bold', fontSize: 16 },
  rowXp: { color: '#38BDF8', fontWeight: 'bold' },

  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 50 },
});
