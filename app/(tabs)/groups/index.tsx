import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../../src/services/api';
import { useAuthStore } from '../../../src/store/authStore';

type GroupStub = {
  id: number;
  name: string;
  members_count: number;
  admin_name: string;
};

type GroupMember = {
  username: string;
  xp: number;
  status?: string;
};

type GroupDetails = {
  id: number;
  name: string;
  admin_name: string;
  invite_code: string;
  total_xp: number;
  members: GroupMember[];
};

export default function GroupsScreen() {
  const { username } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'my' | 'join' | 'create'>('my');
  const [groups, setGroups] = useState<GroupStub[]>([]);
  const [loading, setLoading] = useState(false);

  const [newGroupName, setNewGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const [selectedGroup, setSelectedGroup] = useState<GroupDetails | null>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [selectedMember, setSelectedMember] = useState<GroupMember | null>(null);
  const [memberModalVisible, setMemberModalVisible] = useState(false);

  const loadGroups = async () => {
    setLoading(true);
    const data = await api.getMyGroups();
    setGroups(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'my') loadGroups();
    }, [activeTab])
  );

  const openGroupDetails = async (groupStub: GroupStub) => {
    setDetailsModalVisible(true);
    setLoadingDetails(true);

    const data = await api.getGroupDetails(groupStub.id);
    setSelectedGroup((data || groupStub) as GroupDetails);
    setLoadingDetails(false);
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;

    const res = await api.createGroup(newGroupName);
    if (res?.id) {
      Alert.alert('Success', 'Group created.');
      setNewGroupName('');
      setActiveTab('my');
      return;
    }

    Alert.alert('Error', 'Failed to create group.');
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) return;

    const res = await api.joinGroup(inviteCode);
    if (res && (res.message === 'Success' || res.message === 'Joined successfully')) {
      Alert.alert('Success', 'You joined the group.');
      setInviteCode('');
      setActiveTab('my');
      return;
    }

    Alert.alert('Error', res?.error || 'Invalid invite code.');
  };

  const handleLeaveGroup = () => {
    if (!selectedGroup) return;

    const isAdmin = selectedGroup.admin_name === username;
    Alert.alert(
      isAdmin ? 'Delete group?' : 'Leave group?',
      isAdmin ? 'This group will be deleted permanently.' : 'You will leave this group.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isAdmin ? 'Delete' : 'Leave',
          style: 'destructive',
          onPress: async () => {
            await api.leaveGroup(selectedGroup.id);
            setDetailsModalVisible(false);
            loadGroups();
          },
        },
      ]
    );
  };

  const renderGroupItem = ({ item }: { item: GroupStub }) => (
    <TouchableOpacity style={styles.groupCard} onPress={() => openGroupDetails(item)}>
      <Image source={{ uri: `https://api.dicebear.com/9.x/shapes/png?seed=${item.name}` }} style={styles.groupIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.groupName}>{item.name}</Text>
        <Text style={styles.groupMembers}>
          {item.members_count} members • Admin: {item.admin_name}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#64748B" />
    </TouchableOpacity>
  );

  const renderMemberItem = ({ item, index }: { item: GroupMember; index: number }) => {
    const isAdmin = selectedGroup?.admin_name === item.username;
    const isMe = item.username === username;

    return (
      <TouchableOpacity
        style={[styles.memberRow, isMe && styles.meRow]}
        onPress={() => {
          setSelectedMember(item);
          setMemberModalVisible(true);
        }}
      >
        <Text style={styles.rank}>#{index + 1}</Text>
        <Image source={{ uri: `https://api.dicebear.com/9.x/notionists/png?seed=${item.username}` }} style={styles.memberAvatar} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={[styles.memberName, isMe && { color: '#38BDF8' }]}>{item.username}</Text>
            {isAdmin && <Ionicons name="shield-checkmark" size={14} color="#F59E0B" />}
          </View>
          <Text style={styles.memberStatus}>{item.status || 'Offline'}</Text>
        </View>
        <Text style={styles.memberXp}>{item.xp} XP</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Groups</Text>
        <TouchableOpacity onPress={loadGroups} disabled={loading}>
          {loading ? <ActivityIndicator color="#38BDF8" /> : <Ionicons name="reload" size={20} color="#38BDF8" />}
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, activeTab === 'my' && styles.activeTab]} onPress={() => setActiveTab('my')}>
          <Text style={[styles.tabText, activeTab === 'my' && styles.activeTabText]}>List</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'join' && styles.activeTab]} onPress={() => setActiveTab('join')}>
          <Text style={[styles.tabText, activeTab === 'join' && styles.activeTabText]}>Join</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'create' && styles.activeTab]} onPress={() => setActiveTab('create')}>
          <Text style={[styles.tabText, activeTab === 'create' && styles.activeTabText]}>Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {activeTab === 'my' && (
          <FlatList
            data={groups}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderGroupItem}
            ListEmptyComponent={<Text style={styles.emptyText}>No groups yet. Create one or join an existing group.</Text>}
          />
        )}

        {activeTab === 'join' && (
          <View style={styles.formContainer}>
            <Text style={styles.formTitle}>Join by invite code</Text>
            <TextInput
              style={styles.input}
              placeholder="Code (e.g. A1B2)"
              placeholderTextColor="#64748B"
              value={inviteCode}
              onChangeText={setInviteCode}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.mainBtn} onPress={handleJoinGroup}>
              <Text style={styles.btnText}>Join</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'create' && (
          <View style={styles.formContainer}>
            <Text style={styles.formTitle}>Create a group</Text>
            <TextInput
              style={styles.input}
              placeholder="Name (e.g. Grade 11A)"
              placeholderTextColor="#64748B"
              value={newGroupName}
              onChangeText={setNewGroupName}
            />
            <TouchableOpacity style={styles.mainBtn} onPress={handleCreateGroup}>
              <Text style={styles.btnText}>Create</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal visible={detailsModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalFullContainer}>
          {loadingDetails ? (
            <ActivityIndicator size="large" color="#38BDF8" style={{ marginTop: 50 }} />
          ) : (
            selectedGroup && (
              <>
                <View style={styles.detailsHeader}>
                  <Image source={{ uri: `https://api.dicebear.com/9.x/shapes/png?seed=${selectedGroup.name}` }} style={styles.detailsIcon} />
                  <View>
                    <Text style={styles.detailsTitle}>{selectedGroup.name}</Text>
                    <Text style={styles.detailsAdmin}>Creator: @{selectedGroup.admin_name}</Text>
                  </View>
                  <TouchableOpacity style={styles.closeBtn} onPress={() => setDetailsModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#CBD5E1" />
                  </TouchableOpacity>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{selectedGroup.members?.length || 0}</Text>
                    <Text style={styles.statLabel}>Members</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#F59E0B' }]}>{selectedGroup.total_xp || 0}</Text>
                    <Text style={styles.statLabel}>Total XP</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{selectedGroup.invite_code}</Text>
                    <Text style={styles.statLabel}>Invite code</Text>
                  </View>
                </View>

                <View style={styles.listContainer}>
                  <Text style={styles.listTitle}>Top members</Text>
                  <FlatList
                    data={[...(selectedGroup.members || [])].sort((a, b) => b.xp - a.xp)}
                    keyExtractor={(item) => item.username}
                    renderItem={renderMemberItem}
                    contentContainerStyle={{ paddingBottom: 80 }}
                  />
                </View>

                <View style={styles.footerBtn}>
                  <TouchableOpacity style={styles.leaveBtn} onPress={handleLeaveGroup}>
                    <Text style={styles.leaveText}>{selectedGroup.admin_name === username ? 'Delete group' : 'Leave group'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )
          )}
        </View>
      </Modal>

      <Modal visible={memberModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.miniProfileCard}>
            {selectedMember && (
              <>
                <Image
                  source={{ uri: `https://api.dicebear.com/9.x/notionists/png?seed=${selectedMember.username}` }}
                  style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 10, alignSelf: 'center' }}
                />
                <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold', textAlign: 'center' }}>@{selectedMember.username}</Text>
                <Text style={{ color: '#94A3B8', textAlign: 'center', marginBottom: 20 }}>
                  {selectedMember.xp} XP • {selectedMember.status || 'Offline'}
                </Text>

                <TouchableOpacity style={styles.mainBtn} onPress={() => setMemberModalVisible(false)}>
                  <Text style={styles.btnText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60, backgroundColor: '#1E293B' },
  title: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  tabs: { flexDirection: 'row', backgroundColor: '#1E293B', padding: 10, gap: 10 },
  tab: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 8, backgroundColor: '#0F172A' },
  activeTab: { backgroundColor: '#38BDF8' },
  tabText: { color: '#64748B', fontWeight: 'bold' },
  activeTabText: { color: 'white' },
  content: { flex: 1, padding: 20 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 50 },

  groupCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 12, marginBottom: 10 },
  groupIcon: { width: 40, height: 40, marginRight: 15, borderRadius: 8 },
  groupName: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  groupMembers: { color: '#94A3B8', fontSize: 12, marginTop: 4 },

  formContainer: { backgroundColor: '#1E293B', padding: 20, borderRadius: 16 },
  formTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  input: { backgroundColor: '#0F172A', color: 'white', padding: 15, borderRadius: 12, fontSize: 16, marginBottom: 15, borderWidth: 1, borderColor: '#334155' },
  mainBtn: { backgroundColor: '#38BDF8', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

  modalFullContainer: { flex: 1, backgroundColor: '#0F172A' },
  detailsHeader: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 30, backgroundColor: '#1E293B' },
  detailsIcon: { width: 60, height: 60, borderRadius: 15, marginRight: 15 },
  detailsTitle: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  detailsAdmin: { color: '#94A3B8', fontSize: 14 },
  closeBtn: { marginLeft: 'auto', padding: 10 },

  statsRow: { flexDirection: 'row', padding: 20, justifyContent: 'space-around', backgroundColor: '#1E293B', marginTop: 1 },
  statItem: { alignItems: 'center' },
  statValue: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  statLabel: { color: '#64748B', fontSize: 12 },

  listContainer: { flex: 1, padding: 20 },
  listTitle: { color: '#94A3B8', fontSize: 14, fontWeight: 'bold', marginBottom: 10, textTransform: 'uppercase' },
  memberRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 12, borderRadius: 12, marginBottom: 8 },
  meRow: { borderWidth: 1, borderColor: '#38BDF8' },
  rank: { color: '#64748B', width: 25, fontWeight: 'bold' },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 12, backgroundColor: '#0F172A' },
  memberName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  memberStatus: { color: '#64748B', fontSize: 12 },
  memberXp: { color: '#F59E0B', fontWeight: 'bold', fontSize: 14 },

  footerBtn: { padding: 20, position: 'absolute', bottom: 0, width: '100%' },
  leaveBtn: { backgroundColor: '#EF444420', padding: 15, borderRadius: 12, alignItems: 'center' },
  leaveText: { color: '#EF4444', fontWeight: 'bold' },

  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.85)' },
  miniProfileCard: { width: '80%', backgroundColor: '#1E293B', borderRadius: 24, padding: 30 },
});
