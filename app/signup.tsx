import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { signup } from '@/Services/appwrite'; // ✅ from your appwrite.ts

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSignup = async () => {
    if (!name || !email || !password) {
      Alert.alert('Validation Error', 'Please fill all fields.');
      return;
    }
    try {
      const user = await signup(email, password, name);
      if (user) {
        Alert.alert(' Signup Successful', `Welcome ${user.name}`);
        router.replace('/'); // navigate to tabs
      }
    } catch (err: any) {
      Alert.alert('Signup Failed', err.message || 'Unknown error');
    }
  };

  return (
    <View className="flex-1 bg-gray-100 justify-center px-6">
      <Text className="text-3xl font-bold mb-8 text-center">Sign Up</Text>

      <TextInput
        className="bg-white p-4 rounded mb-4 border border-gray-300"
        placeholder="Name"
        value={name}
        onChangeText={setName}
      />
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
        onPress={handleSignup}
        className="bg-green-500 py-4 rounded mb-4"
      >
        <Text className="text-white text-center font-semibold text-lg">Sign Up</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/')}>
        <Text className="text-center text-blue-600">
          Already have an account? Login
        </Text>
      </TouchableOpacity>
    </View>
  );
}
