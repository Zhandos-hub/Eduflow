
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../src/store/authStore';
import { api } from '../../src/services/api';

const screenWidth = Dimensions.get('window').width;

const DEFAULT_CHART_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const SCHOOL_SUBJECTS = [
  { name: 'Computer Science', icon: 'hardware-chip-outline' },
  { name: 'Mathematics', icon: 'calculator-outline' },
  { name: 'Physics', icon: 'flask-outline' },
  { name: 'Chemistry', icon: 'flask-outline' },
  { name: 'Biology', icon: 'leaf-outline' },
  { name: 'History', icon: 'library-outline' },
  { name: 'Geography', icon: 'globe-outline' },
] as const;

const EXAMS = [
  { name: 'IELTS', icon: 'language-outline' },
  { name: 'SAT', icon: 'school-outline' },
  { name: 'UNT', icon: 'book-outline' },
  { name: 'TOEFL', icon: 'chatbubbles-outline' },
] as const;

type ProfileData = {
  level?: number;
  xp?: number;
  total_study_seconds?: number;
  current_streak?: number;
  bio?: string;
};

type StatsData = {
  labels?: string[];
  chart_data?: number[];
  today_breakdown?: Record<number, number>;
};

type Subject = {
  id: number;
  name: string;
  icon_name: string;
  daily_goal_seconds: number;
};

type SubjectTask = {
  id: number;
  subject: number;
  title: string;
  is_completed: boolean;
};

type WizardTab = 'school' | 'exams' | 'custom';

export default function ProfileScreen() {
  const { signOut, username } = useAuthStore();

  // Core data
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectTasks, setSubjectTasks] = useState<Record<number, SubjectTask[]>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Bio modal
  const [bioModalVisible, setBioModalVisible] = useState(false);
  const [tempBio, setTempBio] = useState('');

  // Create subject modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [step, setStep] = useState(1);
  const [activeTab, setActiveTab] = useState<WizardTab>('school');
  const [selectedName, setSelectedName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('book-outline');
  const [tempHours, setTempHours] = useState('1');
  const [tempMinutes, setTempMinutes] = useState('00');
  const [createTaskTitle, setCreateTaskTitle] = useState('');
  const [createTasks, setCreateTasks] = useState<string[]>([]);

  // Edit subject modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');

  // Load profile, stats, subjects, and task previews together.
  const loadData = useCallback(async () => {
    const [profileResponse, statsResponse, subjectResponse] = await Promise.all([
      api.getProfile(),
      api.getStats(),
      api.getSubjects(),
    ]);

    if (profileResponse) {
      const nextProfile = (profileResponse.user?.profile || profileResponse.profile) as ProfileData;
      setProfile(nextProfile);
      setTempBio(nextProfile?.bio || '');
    }

    if (statsResponse) {
      setStats(statsResponse as StatsData);
    }

    const safeSubjects = Array.isArray(subjectResponse) ? (subjectResponse as Subject[]) : [];
    setSubjects(safeSubjects);

    if (safeSubjects.length === 0) {
      setSubjectTasks({});
      return;
    }

    const tasksBySubject = await Promise.all(
      safeSubjects.map(async (subject) => {
        const tasks = await api.getSubjectTasks(subject.id);
        return [subject.id, Array.isArray(tasks) ? (tasks as SubjectTask[]) : []] as const;
      })
    );
    setSubjectTasks(Object.fromEntries(tasksBySubject));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const getLevelProgress = () => {
    const xp = profile?.xp || 0;
    return ((xp % 1000) / 1000) * 100;
  };

  const formatTotalTime = (seconds: number) => `${Math.floor(seconds / 3600)} h`;

  const getSecondsFromState = () =>
    parseInt(tempHours || '0', 10) * 3600 + parseInt(tempMinutes || '0', 10) * 60;

  const normalizeTaskTitle = (title: string) => title.trim();

  const changeTime = (type: 'h' | 'm', delta: number) => {
    if (type === 'h') {
      let value = parseInt(tempHours || '0', 10) + delta;
      if (value < 0) value = 0;
      if (value > 23) value = 23;
      setTempHours(value.toString());
      return;
    }

    let value = parseInt(tempMinutes || '0', 10) + delta;
    if (value < 0) value = 55;
    if (value > 59) value = 0;
    setTempMinutes(value.toString().padStart(2, '0'));
  };

  // Keep create flow state resets in one place to avoid stale modal data.
  const resetCreateState = () => {
    setStep(1);
    setActiveTab('school');
    setSelectedName('');
    setSelectedIcon('book-outline');
    setTempHours('1');
    setTempMinutes('00');
    setCreateTaskTitle('');
    setCreateTasks([]);
  };

  const closeEditModal = () => {
    setEditModalVisible(false);
    setEditingSubject(null);
    setNewTaskTitle('');
    setEditingTaskId(null);
    setEditingTaskTitle('');
  };

  const saveBio = async () => {
    await api.updateProfile({ bio: tempBio });
    setBioModalVisible(false);
    await loadData();
  };

  const handleSelectTemplate = (name: string, icon: string) => {
    setSelectedName(name);
    setSelectedIcon(icon);
    setStep(2);
  };

  const addCreateTask = () => {
    const title = normalizeTaskTitle(createTaskTitle);
    if (!title) return;

    setCreateTasks((prev) => [...prev, title]);
    setCreateTaskTitle('');
  };

  const removeCreateTask = (index: number) => {
    setCreateTasks((prev) => prev.filter((_, i) => i !== index));
  };

  const loadTasksForSubject = async (subjectId: number) => {
    const tasks = await api.getSubjectTasks(subjectId);
    setSubjectTasks((prev) => ({
      ...prev,
      [subjectId]: Array.isArray(tasks) ? (tasks as SubjectTask[]) : [],
    }));
  };

  const openEditSubject = async (subject: Subject) => {
    setEditingSubject(subject);
    setTempHours(Math.floor((subject.daily_goal_seconds || 0) / 3600).toString());
    setTempMinutes(Math.floor(((subject.daily_goal_seconds || 0) % 3600) / 60).toString().padStart(2, '0'));
    setNewTaskTitle('');
    setEditingTaskId(null);
    setEditingTaskTitle('');
    setEditModalVisible(true);

    await loadTasksForSubject(subject.id);
  };

  const finalizeCreation = async () => {
    const cleanName = selectedName.trim();
    if (!cleanName) return;

    const createdSubject = (await api.createSubject(
      cleanName,
      selectedIcon,
      getSecondsFromState()
    )) as Subject | null;

    if (createdSubject?.id && createTasks.length > 0) {
      await Promise.all(createTasks.map((title) => api.createTask(createdSubject.id, title)));
    }

    setCreateModalVisible(false);
    resetCreateState();
    await loadData();
  };

  const saveEdit = async () => {
    if (!editingSubject) return;

    await api.updateSubject(editingSubject.id, { daily_goal_seconds: getSecondsFromState() });
    closeEditModal();
    await loadData();
  };

  const deleteSubject = async () => {
    if (!editingSubject) return;

    Alert.alert('Delete goal?', 'Study history will remain, but this goal will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deleteSubject(editingSubject.id);
          setSubjectTasks((prev) => {
            const next = { ...prev };
            delete next[editingSubject.id];
            return next;
          });
          closeEditModal();
          await loadData();
        },
      },
    ]);
  };

  const currentSubjectTasks: SubjectTask[] = editingSubject ? subjectTasks[editingSubject.id] || [] : [];

  const addTaskToEditingSubject = async () => {
    if (!editingSubject) return;

    const title = normalizeTaskTitle(newTaskTitle);
    if (!title) return;

    const created = (await api.createTask(editingSubject.id, title)) as SubjectTask | null;
    if (!created?.id) return;

    setSubjectTasks((prev) => ({
      ...prev,
      [editingSubject.id]: [...(prev[editingSubject.id] || []), created],
    }));
    setNewTaskTitle('');
  };

  const toggleTask = async (task: SubjectTask) => {
    if (!editingSubject) return;

    const updated = (await api.toggleTask(task.id)) as SubjectTask | null;
    if (!updated?.id) return;

    setSubjectTasks((prev) => ({
      ...prev,
      [editingSubject.id]: (prev[editingSubject.id] || []).map((item) =>
        item.id === task.id ? { ...item, is_completed: updated.is_completed } : item
      ),
    }));
  };

  const startEditTask = (task: SubjectTask) => {
    setEditingTaskId(task.id);
    setEditingTaskTitle(task.title);
  };

  const saveTaskEdit = async () => {
    if (!editingSubject || editingTaskId === null) return;

    const title = normalizeTaskTitle(editingTaskTitle);
    if (!title) return;

    const updated = (await api.updateTask(editingTaskId, { title })) as SubjectTask | null;
    if (!updated?.id) return;

    setSubjectTasks((prev) => ({
      ...prev,
      [editingSubject.id]: (prev[editingSubject.id] || []).map((item) =>
        item.id === editingTaskId ? { ...item, title: updated.title } : item
      ),
    }));
    setEditingTaskId(null);
    setEditingTaskTitle('');
  };

  const deleteTask = async (task: SubjectTask) => {
    if (!editingSubject) return;

    const ok = await api.deleteTask(task.id);
    if (!ok) return;

    setSubjectTasks((prev) => ({
      ...prev,
      [editingSubject.id]: (prev[editingSubject.id] || []).filter((item) => item.id !== task.id),
    }));

    if (editingTaskId === task.id) {
      setEditingTaskId(null);
      setEditingTaskTitle('');
    }
  };

  const chartLabels = stats?.labels?.length ? stats.labels : DEFAULT_CHART_LABELS;
  const chartData = stats?.chart_data?.length ? stats.chart_data : [0, 0, 0, 0, 0, 0, 0];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#38BDF8" />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.username}>@{username}</Text>
            <TouchableOpacity onPress={signOut}>
              <Ionicons name="log-out-outline" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <Image
                source={{ uri: `https://api.dicebear.com/9.x/notionists/png?seed=${username || 'User'}` }}
                style={styles.avatarImage}
              />
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>{profile?.level || 1}</Text>
              </View>
            </View>

            <View style={styles.nameRow}>
              <Text style={styles.displayName}>@{username}</Text>
              <TouchableOpacity
                onPress={() => {
                  setTempBio(profile?.bio || '');
                  setBioModalVisible(true);
                }}
              >
                <Ionicons name="create-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {!!profile?.bio && <Text style={styles.bioText}>{profile.bio}</Text>}

            <View style={styles.xpContainer}>
              <View style={styles.xpRow}>
                <Text style={styles.xpLabel}>XP {profile?.xp || 0}</Text>
                <Text style={styles.xpLabel}>{(Math.floor((profile?.xp || 0) / 1000) + 1) * 1000}</Text>
              </View>
              <View style={styles.xpBarBg}>
                <View style={[styles.xpBarFill, { width: `${getLevelProgress()}%` }]} />
              </View>
              <Text style={styles.xpSubtext}>XP to next level: {1000 - ((profile?.xp || 0) % 1000)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Ionicons name="time" size={20} color="#38BDF8" />
            <Text style={styles.statValue}>{formatTotalTime(profile?.total_study_seconds || 0)}</Text>
            <Text style={styles.statLabel}>Total hours</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="flame" size={20} color={(profile?.current_streak || 0) > 0 ? '#F59E0B' : '#64748B'} />
            <Text
              style={[
                styles.statValue,
                (profile?.current_streak || 0) > 0 ? { color: '#F59E0B' } : { color: 'white' },
              ]}
            >
              {profile?.current_streak || 0}
            </Text>
            <Text style={styles.statLabel}>Streak (days)</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's goals</Text>
          <TouchableOpacity
            onPress={() => {
              resetCreateState();
              setCreateModalVisible(true);
            }}
          >
            <Ionicons name="add-circle" size={28} color="#38BDF8" />
          </TouchableOpacity>
        </View>

        <View style={styles.goalsList}>
          {subjects.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No active goals</Text>
              <Text style={styles.emptySub}>Tap + to add a subject</Text>
            </View>
          )}

          {subjects.map((subject) => {
            const goalSeconds = subject.daily_goal_seconds || 0;
            const progressSeconds = stats?.today_breakdown?.[subject.id] || 0;
            const percent = goalSeconds > 0 ? Math.min((progressSeconds / goalSeconds) * 100, 100) : 0;
            const isDone = goalSeconds > 0 && progressSeconds >= goalSeconds;
            const previewTasks = subjectTasks[subject.id] || [];

            return (
              <TouchableOpacity key={subject.id} style={styles.goalCard} onPress={() => openEditSubject(subject)}>
                <View style={[styles.goalIcon, isDone && { backgroundColor: '#10B98120' }]}>
                  <Ionicons name={subject.icon_name as any} size={20} color={isDone ? '#10B981' : '#38BDF8'} />
                </View>
                <View style={styles.goalMain}>
                  <Text style={styles.goalName}>{subject.name}</Text>
                  <View style={styles.goalProgressBg}>
                    <View
                      style={[
                        styles.goalProgressFill,
                        { width: `${percent}%`, backgroundColor: isDone ? '#10B981' : '#38BDF8' },
                      ]}
                    />
                  </View>
                  {previewTasks.length > 0 && (
                    <View style={styles.goalTasksPreview}>
                      {previewTasks.slice(0, 3).map((task) => (
                        <View key={task.id} style={styles.goalTaskRow}>
                          <Ionicons
                            name={task.is_completed ? 'checkmark-circle' : 'ellipse-outline'}
                            size={14}
                            color={task.is_completed ? '#10B981' : '#64748B'}
                          />
                          <Text numberOfLines={1} style={[styles.goalTaskText, task.is_completed && styles.goalTaskTextDone]}>
                            {task.title}
                          </Text>
                        </View>
                      ))}
                      {previewTasks.length > 3 && (
                        <Text style={styles.goalTaskMore}>+{previewTasks.length - 3} more</Text>
                      )}
                    </View>
                  )}
                </View>
                <Text style={[styles.goalPercent, isDone && { color: '#10B981' }]}>
                  {goalSeconds > 0 ? `${Math.floor(percent)}%` : '-'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Activity this week</Text>
        <View style={styles.chartWrapper}>
          <LineChart
            data={{ labels: chartLabels, datasets: [{ data: chartData }] }}
            width={screenWidth - 40}
            height={180}
            withInnerLines={false}
            withOuterLines={false}
            yAxisSuffix="m"
            chartConfig={{
              backgroundColor: '#1E293B',
              backgroundGradientFrom: '#1E293B',
              backgroundGradientTo: '#1E293B',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(56, 189, 248, ${opacity})`,
              labelColor: () => '#94A3B8',
              propsForDots: { r: '4', strokeWidth: '2', stroke: '#38BDF8' },
            }}
            bezier
            style={styles.chart}
          />
        </View>
      </ScrollView>

      <Modal visible={bioModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>About me</Text>
            <Text style={styles.modalSub}>Write a short status shown to others on the leaderboard.</Text>

            <TextInput
              style={[styles.input, styles.bioInput]}
              placeholder="I am learning Python and building..."
              placeholderTextColor="#64748B"
              value={tempBio}
              onChangeText={setTempBio}
              multiline
              maxLength={150}
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setBioModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mainBtn} onPress={saveBio}>
                <Text style={styles.btnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={createModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {step === 1 ? (
              <>
                <Text style={styles.modalTitle}>What do you want to study?</Text>
                <View style={styles.tabs}>
                  <TouchableOpacity
                    onPress={() => setActiveTab('school')}
                    style={[styles.tabBtn, activeTab === 'school' && styles.tabBtnActive]}
                  >
                    <Text style={styles.tabText}>School</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setActiveTab('exams')}
                    style={[styles.tabBtn, activeTab === 'exams' && styles.tabBtnActive]}
                  >
                    <Text style={styles.tabText}>Exams</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setActiveTab('custom')}
                    style={[styles.tabBtn, activeTab === 'custom' && styles.tabBtnActive]}
                  >
                    <Text style={styles.tabText}>Custom</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.gridContainer}>
                  {activeTab === 'school' &&
                    SCHOOL_SUBJECTS.map((item, index) => (
                      <TouchableOpacity key={index} style={styles.gridItem} onPress={() => handleSelectTemplate(item.name, item.icon)}>
                        <Ionicons name={item.icon as any} size={24} color="#38BDF8" />
                        <Text style={styles.gridText}>{item.name}</Text>
                      </TouchableOpacity>
                    ))}

                  {activeTab === 'exams' &&
                    EXAMS.map((item, index) => (
                      <TouchableOpacity key={index} style={styles.gridItem} onPress={() => handleSelectTemplate(item.name, item.icon)}>
                        <Ionicons name={item.icon as any} size={24} color="#F59E0B" />
                        <Text style={styles.gridText}>{item.name}</Text>
                      </TouchableOpacity>
                    ))}

                  {activeTab === 'custom' && (
                    <View style={styles.fullWidth}>
                      <TextInput
                        style={styles.input}
                        placeholder="Subject name"
                        placeholderTextColor="#64748B"
                        value={selectedName}
                        onChangeText={setSelectedName}
                      />
                      <TouchableOpacity
                        style={styles.mainBtn}
                        onPress={() => {
                          if (selectedName.trim()) setStep(2);
                        }}
                      >
                        <Text style={styles.btnText}>Next</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {activeTab !== 'custom' && (
                  <TouchableOpacity
                    onPress={() => {
                      setCreateModalVisible(false);
                      resetCreateState();
                    }}
                  >
                    <Text style={styles.closeLink}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>Daily goal</Text>
                <Text style={styles.modalSub}>{selectedName}</Text>

                <View style={styles.timePicker}>
                  <View style={styles.timeColumn}>
                    <TouchableOpacity onPress={() => changeTime('h', 1)}>
                      <Ionicons name="chevron-up" size={30} color="#38BDF8" />
                    </TouchableOpacity>
                    <Text style={styles.timeValue}>{tempHours}</Text>
                    <Text style={styles.timeLabel}>HOUR</Text>
                    <TouchableOpacity onPress={() => changeTime('h', -1)}>
                      <Ionicons name="chevron-down" size={30} color="#38BDF8" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.colon}>:</Text>

                  <View style={styles.timeColumn}>
                    <TouchableOpacity onPress={() => changeTime('m', 5)}>
                      <Ionicons name="chevron-up" size={30} color="#38BDF8" />
                    </TouchableOpacity>
                    <Text style={styles.timeValue}>{tempMinutes}</Text>
                    <Text style={styles.timeLabel}>MIN</Text>
                    <TouchableOpacity onPress={() => changeTime('m', -5)}>
                      <Ionicons name="chevron-down" size={30} color="#38BDF8" />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.microTitle}>Microtasks (optional)</Text>
                <View style={styles.taskInputRow}>
                  <TextInput
                    style={[styles.input, styles.taskInput]}
                    placeholder="For example: solve 5 exercises"
                    placeholderTextColor="#64748B"
                    value={createTaskTitle}
                    onChangeText={setCreateTaskTitle}
                    onSubmitEditing={addCreateTask}
                    returnKeyType="done"
                    maxLength={120}
                  />
                  <TouchableOpacity style={styles.addTaskBtn} onPress={addCreateTask}>
                    <Ionicons name="add" size={20} color="white" />
                  </TouchableOpacity>
                </View>

                {createTasks.map((task, index) => (
                  <View key={`${task}-${index}`} style={styles.taskRow}>
                    <Ionicons name="ellipse-outline" size={20} color="#64748B" />
                    <Text style={styles.taskText}>{task}</Text>
                    <TouchableOpacity onPress={() => removeCreateTask(index)}>
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}

                <TouchableOpacity style={styles.mainBtn} onPress={finalizeCreation}>
                  <Text style={styles.btnText}>Create</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setStep(1)}>
                  <Text style={styles.closeLink}>Back</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.editHeaderRow}>
              <Text style={styles.modalTitle}>{editingSubject?.name}</Text>
              <TouchableOpacity onPress={deleteSubject} style={styles.trashBtn}>
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            </View>

            <View style={styles.timePicker}>
              <View style={styles.timeColumn}>
                <TouchableOpacity onPress={() => changeTime('h', 1)}>
                  <Ionicons name="chevron-up" size={30} color="#38BDF8" />
                </TouchableOpacity>
                <Text style={styles.timeValue}>{tempHours}</Text>
                <TouchableOpacity onPress={() => changeTime('h', -1)}>
                  <Ionicons name="chevron-down" size={30} color="#38BDF8" />
                </TouchableOpacity>
              </View>

              <Text style={styles.colon}>:</Text>

              <View style={styles.timeColumn}>
                <TouchableOpacity onPress={() => changeTime('m', 5)}>
                  <Ionicons name="chevron-up" size={30} color="#38BDF8" />
                </TouchableOpacity>
                <Text style={styles.timeValue}>{tempMinutes}</Text>
                <TouchableOpacity onPress={() => changeTime('m', -5)}>
                  <Ionicons name="chevron-down" size={30} color="#38BDF8" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.microTitle}>Microtasks</Text>
            <View style={styles.taskInputRow}>
              <TextInput
                style={[styles.input, styles.taskInput]}
                placeholder="Add a microtask"
                placeholderTextColor="#64748B"
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                onSubmitEditing={addTaskToEditingSubject}
                returnKeyType="done"
                maxLength={120}
              />
              <TouchableOpacity style={styles.addTaskBtn} onPress={addTaskToEditingSubject}>
                <Ionicons name="add" size={20} color="white" />
              </TouchableOpacity>
            </View>

            {currentSubjectTasks.length === 0 && <Text style={styles.emptyTaskText}>No microtasks yet</Text>}

            {currentSubjectTasks.map((task) => (
              <View key={task.id} style={styles.taskRow}>
                <TouchableOpacity onPress={() => toggleTask(task)} style={styles.taskCheckBtn}>
                  <Ionicons
                    name={task.is_completed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={task.is_completed ? '#10B981' : '#64748B'}
                  />
                </TouchableOpacity>

                {editingTaskId === task.id ? (
                  <TextInput
                    style={[styles.input, styles.taskInput, styles.taskEditInput]}
                    value={editingTaskTitle}
                    onChangeText={setEditingTaskTitle}
                    onSubmitEditing={saveTaskEdit}
                    returnKeyType="done"
                    autoFocus
                    maxLength={120}
                  />
                ) : (
                  <Text style={[styles.taskText, task.is_completed && styles.taskTextDone]}>{task.title}</Text>
                )}

                {editingTaskId === task.id ? (
                  <TouchableOpacity onPress={saveTaskEdit} style={styles.taskActionBtn}>
                    <Ionicons name="checkmark" size={18} color="#10B981" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => startEditTask(task)} style={styles.taskActionBtn}>
                    <Ionicons name="create-outline" size={18} color="#38BDF8" />
                  </TouchableOpacity>
                )}

                {editingTaskId === task.id ? (
                  <TouchableOpacity
                    onPress={() => {
                      setEditingTaskId(null);
                      setEditingTaskTitle('');
                    }}
                    style={styles.taskActionBtn}
                  >
                    <Ionicons name="close-outline" size={20} color="#64748B" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => deleteTask(task)} style={styles.taskActionBtn}>
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <View style={styles.modalButtonRowWithTopMargin}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeEditModal}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.mainBtn, styles.flexMainBtn]} onPress={saveEdit}>
                <Text style={styles.btnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  scrollContent: { padding: 20, paddingTop: 50, paddingBottom: 100 },

  header: { marginBottom: 25 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  username: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  profileCard: { alignItems: 'center' },
  avatarContainer: { position: 'relative', marginBottom: 15 },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#38BDF8',
    backgroundColor: '#1E293B',
  },
  levelBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    backgroundColor: '#38BDF8',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: '#0F172A',
  },
  levelText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  displayName: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  bioText: { color: '#94A3B8', fontSize: 13, marginTop: 8, marginBottom: 8, textAlign: 'center' },

  xpContainer: { width: '100%', maxWidth: 300 },
  xpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  xpLabel: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold' },
  xpBarBg: { height: 8, backgroundColor: '#1E293B', borderRadius: 4, overflow: 'hidden', marginBottom: 5 },
  xpBarFill: { height: '100%', backgroundColor: '#38BDF8' },
  xpSubtext: { color: '#64748B', fontSize: 10, textAlign: 'center' },

  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 30 },
  statBox: { flex: 1, backgroundColor: '#1E293B', borderRadius: 16, padding: 15, alignItems: 'center' },
  statValue: { color: 'white', fontSize: 20, fontWeight: 'bold', marginVertical: 5 },
  statLabel: { color: '#64748B', fontSize: 12 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  goalsList: { marginBottom: 30 },
  emptyState: { alignItems: 'center', padding: 20, backgroundColor: '#1E293B', borderRadius: 16 },
  emptyText: { color: 'white', fontWeight: 'bold', marginBottom: 5 },
  emptySub: { color: '#64748B', fontSize: 12 },

  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  goalMain: { flex: 1 },
  goalName: { color: 'white', fontWeight: 'bold', fontSize: 15, marginBottom: 6 },
  goalProgressBg: { height: 4, backgroundColor: '#0F172A', borderRadius: 2, width: '100%' },
  goalProgressFill: { height: '100%', borderRadius: 2 },
  goalPercent: { color: '#64748B', fontSize: 12, fontWeight: 'bold', marginLeft: 12 },
  goalTasksPreview: { marginTop: 8, gap: 4 },
  goalTaskRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  goalTaskText: { color: '#CBD5E1', fontSize: 12, flex: 1 },
  goalTaskTextDone: { color: '#94A3B8', textDecorationLine: 'line-through' },
  goalTaskMore: { color: '#64748B', fontSize: 11, marginTop: 2 },

  chartWrapper: { backgroundColor: '#1E293B', borderRadius: 16, padding: 10, alignItems: 'center' },
  chart: { borderRadius: 16 },

  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.85)' },
  modalContent: { width: '90%', backgroundColor: '#1E293B', borderRadius: 24, padding: 20 },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 5 },
  modalSub: { color: '#94A3B8', textAlign: 'center', marginBottom: 20 },
  modalButtonRow: { flexDirection: 'row', gap: 10 },
  modalButtonRowWithTopMargin: { flexDirection: 'row', gap: 10, marginTop: 20 },

  tabs: { flexDirection: 'row', backgroundColor: '#0F172A', borderRadius: 10, padding: 3, marginBottom: 20 },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabBtnActive: { backgroundColor: '#334155' },
  tabText: { color: 'white', fontSize: 12, fontWeight: 'bold' },

  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', minHeight: 150 },
  gridItem: { width: '45%', backgroundColor: '#334155', padding: 12, borderRadius: 12, alignItems: 'center' },
  gridText: { color: 'white', marginTop: 8, fontSize: 14, fontWeight: 'bold' },
  fullWidth: { width: '100%' },

  input: {
    backgroundColor: '#0F172A',
    color: 'white',
    padding: 15,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#334155',
  },
  bioInput: { height: 100, textAlignVertical: 'top' },

  timePicker: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  timeColumn: { alignItems: 'center' },
  timeValue: { color: 'white', fontSize: 32, fontWeight: 'bold', marginVertical: 5, width: 60, textAlign: 'center' },
  timeLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold' },
  colon: { color: 'white', fontSize: 32, fontWeight: 'bold', marginHorizontal: 10, paddingBottom: 15 },

  microTitle: { color: '#CBD5E1', fontSize: 13, fontWeight: 'bold', marginBottom: 8 },
  taskInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  taskInput: { flex: 1, marginBottom: 0, paddingVertical: 11, fontSize: 14 },
  taskEditInput: { marginBottom: 0 },
  addTaskBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#38BDF8',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
    gap: 8,
  },
  taskText: { flex: 1, color: 'white', fontSize: 13 },
  taskTextDone: { color: '#94A3B8', textDecorationLine: 'line-through' },
  taskCheckBtn: { paddingVertical: 4 },
  taskActionBtn: { padding: 4 },
  emptyTaskText: { color: '#64748B', fontSize: 12, marginBottom: 10 },

  mainBtn: {
    backgroundColor: '#38BDF8',
    width: '100%',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  flexMainBtn: { flex: 1, marginTop: 0 },
  btnText: { color: 'white', fontWeight: 'bold' },
  closeLink: { color: '#64748B', textAlign: 'center', marginTop: 15 },

  editHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  trashBtn: { padding: 8, backgroundColor: '#EF444420', borderRadius: 8 },
  cancelBtn: { flex: 1, backgroundColor: '#334155', padding: 15, borderRadius: 12, alignItems: 'center' },
  cancelText: { color: '#CBD5E1', fontWeight: 'bold' },
});
