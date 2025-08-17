import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { icons } from "@/constants/icons";
import { images } from "@/constants/images";
import {
  account,
  getCurrentUser,
  useRealtimeReviews,
  updateUserName,
  updateUserEmail,
  updateUserPassword,
  updateUserProfileImage,
  updateReview,
  deleteReview,
  Review,
} from "@/Services/appwrite";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";

export default function Profile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Fetch all reviews for the user (no movieId filter)
  const { data: reviewsData, loading: reviewsLoading, error: reviewsError } =
    useRealtimeReviews(userId || "", "");

  const [reviews, setReviews] = useState<Review[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          setUserId(user.$id);
          setName(user.name || "");
          setEmail(user.email || "");
          if (user.prefs?.photoURL) {
            setProfileImage(user.prefs.photoURL);
          }
        }
      } catch (err) {
        console.error("Failed to load user:", err);
      } finally {
        setLoadingUser(false);
      }
    };
    loadUser();
  }, []);

  useEffect(() => {
    if (reviewsData) {
      setReviews(reviewsData);
      const start: Record<string, string> = {};
      reviewsData.forEach((r) => (start[r.$id] = r.text));
      setEditing(start);
    }
  }, [reviewsData]);

  // Log review fetch errors
  useEffect(() => {
    if (reviewsError) {
      console.error("Reviews error in Profile:", reviewsError);
      Alert.alert('Error', 'Failed to load reviews: ' + reviewsError.message);
    }
  }, [reviewsError]);

  const handleUpdateName = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Name cannot be empty");
      return;
    }
    try {
      setSaving(true);
      await updateUserName(name.trim());
      Alert.alert("Updated", "Name updated successfully");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to update name");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!email.trim() || !emailPassword.trim()) {
      Alert.alert("Error", "Email and password cannot be empty");
      return;
    }
    try {
      setSaving(true);
      await updateUserEmail(email.trim(), emailPassword.trim());
      Alert.alert("Updated", "Email updated successfully");
      setEmailPassword("");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to update email");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!newPassword.trim()) {
      Alert.alert("Error", "New password cannot be empty");
      return;
    }
    try {
      setSaving(true);
      await updateUserPassword(newPassword.trim(), oldPassword.trim() || undefined);
      Alert.alert("Updated", "Password updated successfully");
      setOldPassword("");
      setNewPassword("");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to update password");
    } finally {
      setSaving(false);
    }
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      try {
        setSaving(true);
        const url = await updateUserProfileImage(result.assets[0].uri);
        setProfileImage(url);
        Alert.alert("Updated", "Profile image updated successfully");
      } catch (err: any) {
        Alert.alert("Error", err?.message || "Failed to update profile image");
      } finally {
        setSaving(false);
      }
    }
  };

  const handleUpdateReview = async (id: string) => {
    const newText = editing[id]?.trim() ?? "";
    if (!newText) {
      Alert.alert("Error", "Review text cannot be empty");
      return;
    }
    try {
      setUpdatingIds((prev) => ({ ...prev, [id]: true }));
      setReviews((prev) => prev.map((r) => (r.$id === id ? { ...r, text: newText } : r)));
      await updateReview(id, { text: newText });
      Alert.alert("Updated", "Review updated successfully");
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to update review");
    } finally {
      setUpdatingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDeleteReview = (id: string) => {
    Alert.alert("Delete review?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            setDeletingIds((prev) => ({ ...prev, [id]: true }));
            setReviews((r) => r.filter((x) => x.$id !== id));
            await deleteReview(id);
            Alert.alert("Deleted", "Review deleted successfully");
          } catch (err: any) {
            Alert.alert("Error", err?.message || "Failed to delete review");
          } finally {
            setDeletingIds((prev) => ({ ...prev, [id]: false }));
          }
        },
      },
    ]);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await account.deleteSession("current");
            router.replace("/signup");
          } catch (err: any) {
            Alert.alert("Error", err?.message || "Failed to log out");
          }
        },
      },
    ]);
  };

  if (loadingUser) {
    return (
      <View className="flex-1 bg-primary items-center justify-center">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
      <Image source={images.bg} className="absolute w-full z-0" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{
            paddingBottom: insets.bottom + 100,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Image source={icons.logo} className="w-12 h-10 mt-20 mb-5 mx-auto" />

          <TouchableOpacity onPress={handlePickImage} className="mx-auto mb-6">
            <Image
              source={
                profileImage
                  ? { uri: profileImage }
                  : { uri: "https://via.placeholder.com/100" }
              }
              className="w-24 h-24 rounded-full border-2 border-white"
            />
            <Text className="text-white text-center mt-2">Change Photo</Text>
          </TouchableOpacity>

          {/* Name */}
          <TextInput
            placeholder="Name"
            placeholderTextColor="#8F9BB3"
            value={name}
            onChangeText={setName}
            className="bg-black/20 rounded-xl px-4 py-3 text-white mb-2"
          />
          <TouchableOpacity
            onPress={handleUpdateName}
            disabled={saving}
            className="bg-white rounded-xl items-center justify-center h-12 mb-5"
          >
            {saving ? <ActivityIndicator /> : <Text className="text-black font-semibold">Update Name</Text>}
          </TouchableOpacity>

          {/* Email */}
          <TextInput
            placeholder="New Email"
            placeholderTextColor="#8F9BB3"
            value={email}
            onChangeText={setEmail}
            className="bg-black/20 rounded-xl px-4 py-3 text-white mb-2"
          />
          <TextInput
            placeholder="Current Password"
            placeholderTextColor="#8F9BB3"
            value={emailPassword}
            onChangeText={setEmailPassword}
            secureTextEntry
            className="bg-black/20 rounded-xl px-4 py-3 text-white mb-2"
          />
          <TouchableOpacity
            onPress={handleUpdateEmail}
            disabled={saving}
            className="bg-white rounded-xl items-center justify-center h-12 mb-5"
          >
            {saving ? <ActivityIndicator /> : <Text className="text-black font-semibold">Update Email</Text>}
          </TouchableOpacity>

          {/* Password */}
          <TextInput
            placeholder="Old Password"
            placeholderTextColor="#8F9BB3"
            value={oldPassword}
            onChangeText={setOldPassword}
            secureTextEntry
            className="bg-black/20 rounded-xl px-4 py-3 text-white mb-2"
          />
          <TextInput
            placeholder="New Password"
            placeholderTextColor="#8F9BB3"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            className="bg-black/20 rounded-xl px-4 py-3 text-white mb-2"
          />
          <TouchableOpacity
            onPress={handleUpdatePassword}
            disabled={saving}
            className="bg-white rounded-xl items-center justify-center h-12 mb-5"
          >
            {saving ? <ActivityIndicator /> : <Text className="text-black font-semibold">Update Password</Text>}
          </TouchableOpacity>

          {/* Logout Button */}
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-red-500 rounded-xl items-center justify-center h-12 mt-8 mb-8"
          >
            <Text className="text-white font-semibold">Logout</Text>
          </TouchableOpacity>

          {/* Reviews */}
          <Text className="text-lg text-white font-bold mb-3">Your Reviews</Text>
          {reviewsLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : reviewsError ? (
            <Text className="text-red-400">
              {reviewsError?.message || "Failed to load your reviews."}
            </Text>
          ) : reviews.length === 0 ? (
            <Text className="text-white/70">You haven’t written any reviews yet.</Text>
          ) : (
            <View className="gap-4">
              {reviews.map((rev) => (
                <View key={rev.$id} className="bg-black/30 rounded-2xl p-4 border border-white/10">
                  <Text className="text-white font-semibold mb-1">{rev.username}</Text>
                  <Text className="text-light-200 text-sm mb-3 italic">
                    {rev.movieTitle || "Unknown Movie"}
                  </Text>
                  <TextInput
                    multiline
                    placeholder="Write your thoughts…"
                    placeholderTextColor="#8F9BB3"
                    value={editing[rev.$id] ?? ""}
                    onChangeText={(t) => setEditing((prev) => ({ ...prev, [rev.$id]: t }))}
                    className="bg-black/20 rounded-xl p-3 text-white min-h-[72px]"
                  />
                  <View className="flex-row gap-3 mt-3">
                    <TouchableOpacity
                      onPress={() => handleUpdateReview(rev.$id)}
                      disabled={!!updatingIds[rev.$id]}
                      className={`flex-1 h-11 rounded-xl items-center justify-center ${
                        updatingIds[rev.$id] ? "bg-white/30" : "bg-white"
                      }`}
                    >
                      {updatingIds[rev.$id] ? (
                        <ActivityIndicator />
                      ) : (
                        <Text className="text-black font-semibold">Update</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteReview(rev.$id)}
                      disabled={!!deletingIds[rev.$id]}
                      className={`w-28 h-11 rounded-xl items-center justify-center ${
                        deletingIds[rev.$id] ? "bg-red-500/40" : "bg-red-500"
                      }`}
                    >
                      {deletingIds[rev.$id] ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text className="text-white font-semibold">Delete</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}