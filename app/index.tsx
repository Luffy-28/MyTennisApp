import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { login, getCurrentUser } from '@/Services/appwrite';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Check if user is already logged in on component mount
  useEffect(() => {
    const checkSession = async () => {
      const user = await getCurrentUser();
      if (user) {
        router.replace('/(tabs)'); // Navigate to tabs if already logged in
      }
    };
    checkSession();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Validation Error', 'Please enter email and password.');
      return;
    }
    try {
      const user = await login(email, password);
      if (user) {
        router.replace('/(tabs)'); // Navigate to tabs
      }
    } catch (err: any) {
      Alert.alert('Login Failed', err.message || 'Unknown error');
    }
  };

  return (
    <View className="flex-1 bg-gray-100 justify-center px-6">
      <Text className="text-3xl font-bold mb-8 text-center">Login</Text>

      <TextInput
        className="bg-white p-4 rounded mb-4 border border-gray-300"
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        className="bg-white p-4 rounded mb-6 border border-gray-300"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity
        onPress={handleLogin}
        className="bg-blue-500 py-4 rounded mb-4"
      >
        <Text className="text-white text-center font-semibold text-lg">Login</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/signup')}>
        <Text className="text-center text-blue-600">
          Don’t have an account? Sign up
        </Text>
      </TouchableOpacity>
    </View>
  );
}

