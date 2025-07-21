import { View, Text, TouchableOpacity, Alert } from 'react-native';
import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { logout, getCurrentUser } from '@/Services/appwrite';

const profile = () => {
  const [user, setUser] = useState<any>(null); // Adjust type based on your User type

  // Check session on mount
  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        router.replace('/signup'); // Redirect to login if no session
      } else {
        setUser(currentUser);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      Alert.alert('Success', 'You have been logged out.');
      router.replace('/signup'); // Navigate to login screen
    } catch (err: any) {
      Alert.alert('Logout Failed', err.message || 'No active session or permission issue');
    }
  };

  return (
    <View className="flex-1 bg-gray-100 justify-center px-6">
      <Text className="text-3xl font-bold mb-8 text-center">Profile</Text>
      {user ? (
        <View className="mb-6">
          <Text className="text-lg font-semibold text-center">Welcome, {user.name}</Text>
          <Text className="text-base text-center text-gray-600">{user.email}</Text>
        </View>
      ) : (
        <Text className="text-base text-center text-gray-600 mb-6">Loading user...</Text>
      )}
      <TouchableOpacity
        onPress={handleLogout}
        className="bg-red-500 py-4 rounded mb-4"
      >
        <Text className="text-white text-center font-semibold text-lg">Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

export default profile;