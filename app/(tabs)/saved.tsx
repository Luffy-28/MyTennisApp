import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  Bookmark,
  deleteBookmark,
  getBookmarks,
  getCurrentUser,
} from '@/Services/appwrite';
import { fetchBMovieDetails } from '@/Services/api';
import { images } from '@/constants/images';

type EnrichedBookmark = Bookmark & {
  releaseDate?: string;
  voteAverage?: number;
};

export default function Saved() {
  const [bookmarks, setBookmarks] = useState<EnrichedBookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserAndBookmarks = async () => {
      try {
        const user = await getCurrentUser();
        if (!user) {
          console.warn('⚠️ No user logged in');
          setLoading(false);
          return;
        }

        setUserId(user.$id);
        const rawBookmarks = await getBookmarks(user.$id);

        const enriched = await Promise.all(
          rawBookmarks.map(async (b) => {
            const details = await fetchBMovieDetails(parseInt(b.movieId.toString()));
            return {
              ...b,
              title: details.title,
              releaseDate: details.releaseDate,
              voteAverage: details.voteAverage,
            };
          })
        );

        setBookmarks(enriched);
      } catch (error) {
        console.error('❌ Failed to load bookmarks:', error);
        Alert.alert('Error', 'Failed to load bookmarks.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndBookmarks();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteBookmark(id);
      setBookmarks((prev) => prev.filter((b) => b.$id !== id));
    } catch (err) {
      Alert.alert('Error', 'Failed to delete bookmark');
    }
  };

  const renderItem = ({ item }: { item: EnrichedBookmark }) => (
    <TouchableOpacity
      className="bg-white rounded-xl shadow-lg mb-6 mx-1 overflow-hidden w-[32%]"
      onPress={() => router.push(`/movies/${item.movieId}`)}
    >
      <Image
        source={{ uri: item.posterPath }}
        className="w-full h-40 rounded-t-xl"
        resizeMode="cover"
      />
      <View className="p-2">
        <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
          {item.title}
        </Text>

        <View className="flex-row items-center justify-between mt-1">
          <View className="flex-row items-center gap-x-1">
            <Image source={require('@/assets/icons/star.png')} className="w-4 h-4" />
            <Text className="text-sm text-yellow-500 font-bold">
              {item.voteAverage ? (item.voteAverage / 2).toFixed(1) : 'N/A'}
            </Text>
          </View>
          <Text className="text-xs text-gray-500 font-semibold">
            {item.releaseDate ? item.releaseDate.split('-')[0] : 'N/A'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => handleDelete(item.$id)}
          className="mt-2 bg-red-500 px-3 py-1 rounded"
        >
          <Text className="text-white font-semibold text-center">Remove</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text className="text-gray-500 mt-3">Loading bookmarks...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-primary">
      <Image source={images.bg} className="absolute w-full z-0"/>
      <Text className="text-2xl font-bold mb-4 text-gray-800">⭐ Your Bookmarks</Text>

      {bookmarks.length === 0 ? (
        <Text className="text-gray-500 text-center mt-10">
          You haven’t bookmarked any movies yet.
        </Text>
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={(item) => item.$id}
          renderItem={renderItem}
          numColumns={3}
          columnWrapperStyle={{ justifyContent: 'space-between' }}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </View>
  );
}
