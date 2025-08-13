import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { icons } from "@/constants/icons";
import { images } from "@/constants/images";
import { getCurrentUser, getBookmarks, deleteBookmark } from "@/Services/appwrite";
import { fetchMoviesDetials } from "@/Services/api";
import { useRouter } from "expo-router";

interface Bookmark {
  $id: string;
  userId: string;
  movieId: number;
  movieTittle: string;
  posterPath: string;
}

interface MovieDetails {
  id: number;
  title: string;
  overview: string | null;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
}

export default function Saved() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [movies, setMovies] = useState<(MovieDetails & { bookmarkId: string })[]>([]);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const user = await getCurrentUser();
        if (!user) throw new Error("No active session");

        const bms = await getBookmarks(user.$id);
        const details = await Promise.all(
          bms.map(async (bm) => {
            const movie = await fetchMoviesDetials(String(bm.movieId));
            return { ...movie, bookmarkId: bm.$id };
          })
        );

        setMovies(details);
      } catch (err) {
        console.error("❌ Error loading bookmarks:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleDeleteBookmark = (bookmarkId: string) => {
    Alert.alert("Remove Bookmark?", "This will remove the movie from your saved list.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            setDeletingIds((prev) => ({ ...prev, [bookmarkId]: true }));
            await deleteBookmark(bookmarkId);
            setMovies((prev) => prev.filter((m) => m.bookmarkId !== bookmarkId));
          } catch (err) {
            Alert.alert("Error", "Failed to remove bookmark.");
          } finally {
            setDeletingIds((prev) => ({ ...prev, [bookmarkId]: false }));
          }
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-primary">
      <Image source={images.bg} className="absolute w-full z-0" />

      <FlatList
        data={movies}
        keyExtractor={(item) => item.bookmarkId}
        contentContainerStyle={{ padding: 20, paddingTop: 80 }}
        ListHeaderComponent={() => (
          <View>
            {/* App Logo */}
            <Image source={icons.logo} className="w-12 h-10 mb-3 mx-auto" />
            {/* Header Below Logo */}
            <>
              <Text className="text-white text-lg pt-2 px-2 py-2 pb-2 mt-3 font-bold text-center mb-1">
                Your Saved Movies
              </Text>
            </>
          </View>
        )}
        ListEmptyComponent={() =>
          loading ? (
            <ActivityIndicator size="large" color="#fff" style={{ marginTop: 50 }} />
          ) : (
            <Text className="text-white text-center mt-10">
              You haven’t saved any movies yet.
            </Text>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => router.push(`/movies/${item.id}`)}
            className="flex-row bg-black/40 rounded-2xl mb-4 p-4 border border-white/10"
          >
            <Image
              source={{
                uri: item.poster_path
                  ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                  : "https://via.placeholder.com/100x150",
              }}
              className="w-20 h-28 rounded-lg"
            />
            <View className="flex-1 ml-4 justify-between">
              <View>
                <Text className="text-white font-bold text-lg">{item.title}</Text>
                <Text className="text-white/70 text-xs">
                  {item.release_date ? item.release_date.split("-")[0] : "N/A"} • ⭐{" "}
                  {item.vote_average.toFixed(1)}
                </Text>
                <Text className="text-white/80 mt-1 text-sm" numberOfLines={3}>
                  {item.overview || "No description available."}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteBookmark(item.bookmarkId)}
                disabled={!!deletingIds[item.bookmarkId]}
                className="bg-red-500 rounded-xl px-3 py-1 self-start mt-2"
              >
                {deletingIds[item.bookmarkId] ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text className="text-white text-sm font-semibold">Remove</Text>
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
