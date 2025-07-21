import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity } from 'react-native';
import { getBookmarks, deleteBookmark} from '@/Services/appwrite';

export default function Saved({ userId }: { userId: string }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useEffect(() => {
    getBookmarks(userId).then((res) => {
      if (res) setBookmarks(res);
    });
  }, [userId]);

  const handleDelete = async (id: string) => {
    await deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.$id !== id));
  };

  const renderItem = ({ item }: { item: Bookmark }) => (
    <View className="bg-white rounded-lg shadow p-3 mb-4 flex-1 mx-1 items-center">
      <Image
        source={{ uri: item.poster_url }}
        className="w-full h-44 rounded mb-2"
        resizeMode="cover"
      />
      <Text className="font-semibold text-base text-center">{item.title}</Text>
      <TouchableOpacity
        onPress={() => handleDelete(item.$id)}
        className="mt-2 bg-red-500 px-3 py-1 rounded"
      >
        <Text className="text-white font-semibold">Remove</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View className="flex-1 bg-gray-50 px-4 pt-5">
      <Text className="text-2xl font-bold mb-4">⭐ Your Bookmarks</Text>
      <FlatList
        data={bookmarks}
        keyExtractor={(item) => item.$id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}
