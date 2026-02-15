import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Animated,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useTimerStore } from '../../src/store/timerStore';
import { api } from '../../src/services/api';

const { width } = Dimensions.get('window');
const SIZE = width * 0.75;
const STROKE_WIDTH = 12;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function TimerScreen() {
  const router = useRouter();
  const { seconds, isActive, selectedSubject, startTimer, stopTimer, resetTimer, setSubject } = useTimerStore();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const loadData = async () => {
    const data = await api.getSubjects();
    const safeSubjects = data || [];
    setSubjects(safeSubjects);

    if (selectedSubject) {
      const exists = safeSubjects.find((subject: any) => subject.id === selectedSubject.id);
      if (!exists) setSubject(null as any);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    const goal = selectedSubject?.daily_goal_seconds || 3600;
    const progress = Math.min(seconds / goal, 1);

    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [seconds, selectedSubject]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h > 0 ? `${h}:` : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleToggle = async () => {
    if (!isActive) {
      if (!selectedSubject) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setModalVisible(true);
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      startTimer();
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    stopTimer();

    if (selectedSubject && seconds > 5) {
      const saved = await api.saveSession(selectedSubject.id, seconds);
      if (saved) {
        Alert.alert('Great job!', `You studied ${selectedSubject.name} with strong focus.`);
        resetTimer();
        loadData();
      }
    } else {
      resetTimer();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <Text style={styles.hintText}>Now studying:</Text>
        <TouchableOpacity
          style={[styles.subjectSelector, isActive && styles.disabledSelector]}
          onPress={() => setModalVisible(true)}
          disabled={isActive}
        >
          <Ionicons name={selectedSubject?.icon_name as any || 'book-outline'} size={22} color={selectedSubject ? '#38BDF8' : 'white'} />
          <Text style={styles.subjectText}>{selectedSubject ? selectedSubject.name : 'Choose subject'}</Text>
          {!isActive && <Ionicons name="chevron-down" size={18} color="#64748B" />}
        </TouchableOpacity>
      </View>

      <View style={styles.timerWrapper}>
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <LinearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#38BDF8" />
              <Stop offset="100%" stopColor="#818CF8" />
            </LinearGradient>
          </Defs>

          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke="#1E293B"
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />

          <AnimatedCircle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke="url(#grad)"
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={progressAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [CIRCUMFERENCE, 0],
            })}
            strokeLinecap="round"
            rotation="-90"
            origin={`${SIZE / 2}, ${SIZE / 2}`}
          />
        </Svg>

        <View style={styles.timeOverlay}>
          <Text style={styles.timerNumbers}>{formatTime(seconds)}</Text>
          <Text style={styles.statusLabel}>{isActive ? 'Focus mode is active...' : 'Ready to start'}</Text>
        </View>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.actionBtn, isActive ? styles.stopBtn : styles.startBtn]}
          onPress={handleToggle}
        >
          <Ionicons name={isActive ? 'stop' : 'play'} size={24} color="white" />
          <Text style={styles.btnText}>{isActive ? 'STOP' : 'START'}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choose a subject</Text>

            {subjects.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No subjects yet</Text>
                <TouchableOpacity
                  style={styles.createBtn}
                  onPress={() => {
                    setModalVisible(false);
                    router.push('/(tabs)/profile');
                  }}
                >
                  <Text style={styles.createBtnText}>+ Add in profile</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={subjects}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalItem}
                    onPress={() => {
                      setSubject(item);
                      setModalVisible(false);
                      Haptics.selectionAsync();
                    }}
                  >
                    <View style={styles.iconCircle}>
                      <Ionicons name={item.icon_name as any || 'book'} size={18} color="#38BDF8" />
                    </View>
                    <Text style={styles.modalItemText}>{item.name}</Text>
                    {selectedSubject?.id === item.id && <Ionicons name="checkmark-circle" size={20} color="#38BDF8" />}
                  </TouchableOpacity>
                )}
              />
            )}

            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', alignItems: 'center' },
  topSection: { marginTop: 60, alignItems: 'center' },
  hintText: { color: '#64748B', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  subjectSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    gap: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  disabledSelector: { opacity: 0.6 },
  subjectText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  timerWrapper: { marginTop: 80, justifyContent: 'center', alignItems: 'center' },
  timeOverlay: { position: 'absolute', alignItems: 'center' },
  timerNumbers: {
    color: 'white',
    fontSize: 56,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusLabel: { color: '#64748B', fontSize: 14, marginTop: 5 },

  controls: { position: 'absolute', bottom: 60, width: '100%', alignItems: 'center' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 50,
    borderRadius: 20,
    gap: 10,
    width: width * 0.7,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  startBtn: { backgroundColor: '#38BDF8' },
  stopBtn: { backgroundColor: '#EF4444' },
  btnText: { color: 'white', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },

  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.85)' },
  modalContent: { width: '85%', backgroundColor: '#1E293B', borderRadius: 24, padding: 25, maxHeight: '70%' },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  modalItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#334155' },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  modalItemText: { flex: 1, color: 'white', fontSize: 17 },
  closeBtn: { marginTop: 20, padding: 10 },
  closeBtnText: { color: '#64748B', textAlign: 'center', fontWeight: 'bold' },

  emptyBox: { alignItems: 'center', padding: 20 },
  emptyText: { color: '#64748B', marginBottom: 20 },
  createBtn: { backgroundColor: '#334155', padding: 12, borderRadius: 12 },
  createBtnText: { color: '#38BDF8', fontWeight: 'bold' },
});
