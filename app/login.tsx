import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/services/api';
import { useAuthStore } from '../src/store/authStore';

export default function LoginScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const signIn = useAuthStore((state) => state.signIn);

  const handleAuth = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      const payload = { username, password };
      const data = isLogin ? await api.login(payload) : await api.register(payload);

      if (data?.token) {
        await signIn(data.token, data.user.username);
        router.replace('/(tabs)' as any);
        return;
      }

      if (data?.username) {
        Alert.alert('Username error', Array.isArray(data.username) ? data.username[0] : data.username);
      } else if (data?.password) {
        Alert.alert('Password error', Array.isArray(data.password) ? data.password[0] : data.password);
      } else if (data?.error) {
        Alert.alert('Error', data.error);
      } else if (data?.non_field_errors) {
        Alert.alert('Error', Array.isArray(data.non_field_errors) ? data.non_field_errors[0] : data.non_field_errors);
      } else {
        Alert.alert('Error', 'An unknown error occurred.');
      }
    } catch (error) {
      console.log(error);
      Alert.alert('Network error', 'Server is unavailable. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>EduFlow</Text>
      <Text style={styles.subtitle}>{isLogin ? 'Welcome back!' : 'Create account'}</Text>

      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Username"
          placeholderTextColor="#64748B"
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#64748B"
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
      </View>

      <TouchableOpacity style={styles.btn} onPress={handleAuth} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>{isLogin ? 'SIGN IN' : 'SIGN UP'}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={{ marginTop: 20 }}>
        <Text style={styles.linkText}>
          {isLogin ? "Don't have an account? Create one" : 'Already have an account? Sign in'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { color: '#38BDF8', fontSize: 40, fontWeight: 'bold', marginBottom: 10 },
  subtitle: { color: '#94A3B8', fontSize: 18, marginBottom: 40 },
  inputContainer: { width: '100%', marginBottom: 20 },
  input: { backgroundColor: '#1E293B', color: 'white', borderRadius: 12, padding: 15, marginBottom: 15, fontSize: 16 },
  btn: { backgroundColor: '#38BDF8', width: '100%', padding: 15, borderRadius: 12, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  linkText: { color: '#94A3B8' },
});
