import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Modal, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../../src/services/api';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    const data = await api.getGroupDetails(Number(id));
    setGroup(data);
    setLoading(false);
  };

  const handleUserClick = (user: any) => {
    setSelectedUser(user);
    setModalVisible(true);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#38BDF8" />
      </View>
    );
  }

  if (!group) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'white' }}>Group not found</Text>
      </View>
    );
  }

  const renderMember = ({ item, index }: { item: any; index: number }) => (
    <TouchableOpacity style={styles.memberRow} onPress={() => handleUserClick(item)}>
      <View style={styles.rankBadge}>
        <Text style={styles.rankText}>{index + 1}</Text>
      </View>

      <View style={styles.avatarCircle}>
        <Ionicons name="person" size={20} color="#38BDF8" />
      </View>

      <View style={{ flex: 1, marginLeft: 15 }}>
        <Text style={styles.memberName}>{item.username}</Text>
        <Text style={styles.memberLevel}>Lvl {item.level}</Text>
      </View>

      <Text style={styles.memberXP}>{item.xp} XP</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={28} color="white" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.title}>{group.name}</Text>
        <Text style={styles.subtitle}>Code: {group.invite_code}</Text>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{group.total_users || group.members?.length || 0}</Text>
            <Text style={styles.statLabel}>Members</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{group.total_xp || 0}</Text>
            <Text style={styles.statLabel}>Total XP</Text>
          </View>
        </View>
      </View>

      <View style={styles.listContainer}>
        <Text style={styles.sectionTitle}>Member leaderboard</Text>
        <FlatList
          data={[...(group.members || [])].sort((a: any, b: any) => b.xp - a.xp)}
          renderItem={renderMember}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingBottom: 50 }}
        />
      </View>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalAvatar}>
              <Ionicons name="person" size={60} color="#38BDF8" />
            </View>
            <Text style={styles.modalName}>{selectedUser?.username}</Text>
            <Text style={styles.modalBio}>Member of {group.name}</Text>

            <View style={styles.modalStats}>
              <View style={styles.modalStatBox}>
                <Text style={styles.modalStatValue}>{selectedUser?.level}</Text>
                <Text style={styles.modalStatLabel}>Level</Text>
              </View>
              <View style={styles.modalStatBox}>
                <Text style={styles.modalStatValue}>{selectedUser?.xp}</Text>
                <Text style={styles.modalStatLabel}>XP</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' },

  backBtn: { position: 'absolute', top: 50, left: 20, zIndex: 10, padding: 5, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20 },

  header: { alignItems: 'center', paddingTop: 60, paddingBottom: 30, backgroundColor: '#1E293B' },
  title: { color: 'white', fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: '#64748B', fontSize: 16, marginTop: 5, letterSpacing: 1 },

  statsCard: { flexDirection: 'row', backgroundColor: '#334155', borderRadius: 16, marginTop: 20, padding: 15, width: '80%' },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#38BDF8' },
  statLabel: { color: '#94A3B8', fontSize: 12 },
  divider: { width: 1, backgroundColor: '#475569' },

  listContainer: { flex: 1, backgroundColor: '#0F172A', padding: 20 },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },

  memberRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 12, marginBottom: 10 },
  rankBadge: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#334155', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  rankText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  avatarCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(56, 189, 248, 0.2)', justifyContent: 'center', alignItems: 'center' },
  memberName: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  memberLevel: { color: '#64748B', fontSize: 12 },
  memberXP: { color: '#F59E0B', fontWeight: 'bold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '80%', backgroundColor: '#1E293B', borderRadius: 24, padding: 30, alignItems: 'center' },
  modalAvatar: { marginBottom: 15 },
  modalName: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  modalBio: { color: '#94A3B8', marginBottom: 20 },
  modalStats: { flexDirection: 'row', gap: 20, marginBottom: 25 },
  modalStatBox: { alignItems: 'center', minWidth: 60 },
  modalStatValue: { color: '#38BDF8', fontSize: 22, fontWeight: 'bold' },
  modalStatLabel: { color: '#64748B', fontSize: 12 },
  closeBtn: { backgroundColor: '#334155', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 12 },
  closeBtnText: { color: 'white', fontWeight: 'bold' },
});
