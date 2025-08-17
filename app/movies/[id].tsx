import { View, Text, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import React, { useState, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { fetchMoviesDetials } from '@/Services/api';
import useFetch from '@/Services/useFetch';
import { icons } from '@/constants/icons';
import MovieRating from '../../components/ui/MovieRating';
import {
  getCurrentUser,
  addReview,
  addBookmark,
  getBookmarks,
  deleteBookmark,
  Review,
  Bookmark,
  useRealtimeReviews,
} from '@/Services/appwrite';
import { Models } from 'react-native-appwrite';
import YoutubePlayer from "react-native-youtube-iframe";

interface MovieInfoProps {
  label: string;
  value?: string | number | null;
}

const MovieInfo = ({ label, value }: MovieInfoProps) => (
  <View className='flex-col item-start justify-center mt-5'>
    <Text className='text-light-200 font-normal text-sm'>{label}</Text>
    <Text className='text-light-100 font-bold text-sm mt-2'>{value || 'N/A'}</Text>
  </View>
);

const ReviewComponent = ({ username, userImage, timestamp, rating, text }: Review) => (
  <View className='flex-row items-start bg-dark-200 rounded-lg p-4 mb-3'>
    <Image source={{ uri: userImage }} className='size-10 rounded-full mr-3' resizeMode='cover' />
    <View className='flex-1'>
      <View className='flex-row items-center justify-between'>
        <Text className='text-white font-bold text-base'>{username}</Text>
        <Text className='text-light-200 text-xs'>{new Date(timestamp).toLocaleString()}</Text>
      </View>
      <View className='flex-row mt-1'>
        {[...Array(5)].map((_, index) => (
          <Image
            key={index}
            source={icons.star}
            className='size-4 mr-1'
            resizeMode='contain'
            tintColor={index < rating ? '#FFD700' : '#a8b5db'}
          />
        ))}
      </View>
      <Text className='text-white text-sm mt-2'>{text || 'No review text'}</Text>
    </View>
  </View>
);

const MovieDetails = () => {
  const { id } = useLocalSearchParams();
  const movieId = id ? parseInt(id as string) : 0;
  const { data: movie } = useFetch(() => fetchMoviesDetials(id as string));

  const [user, setUser] = useState<Models.User<Models.Preferences> | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Fetch reviews for this specific movie
  const { data: reviews, loading: reviewsLoading, refetch } = useRealtimeReviews(user?.$id || '', movieId.toString());

  // Fetch current user
  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  // Check if movie is already bookmarked
  useEffect(() => {
    const checkBookmark = async () => {
      if (user && movieId) {
        const bookmarks = await getBookmarks(user.$id);
        const exists = bookmarks.some((b: Bookmark) => b.movieId === movieId);
        setIsBookmarked(exists);
      }
    };
    checkBookmark();
  }, [user, movieId]);

  // Post a new review
  const handlePostReview = async (rating: number, text: string) => {
    if (!user || !movieId || rating === 0 || !text.trim()) {
      Alert.alert('Error', 'Please provide a rating and review text.');
      return;
    }
    try {
      await addReview(movieId.toString(), movie?.title || 'Unknown Movie', rating, text, user);
      refetch();
      Alert.alert('Success', 'Review posted successfully!');
    } catch (error) {
      console.error('Error posting review:', error);
      Alert.alert('Error', 'Failed to post review. Check your session or permissions.');
    }
  };

  // Toggle bookmark
  const handleBookmark = async () => {
    if (!user || !movie) {
      Alert.alert('Login Required', 'Please log in to bookmark this movie.');
      return;
    }

    try {
      const bookmarks = await getBookmarks(user.$id);
      const existing = bookmarks.find((b: Bookmark) => b.movieId === movieId);

      if (existing) {
        await deleteBookmark(existing.$id);
        setIsBookmarked(false);
        Alert.alert('Removed', 'Movie removed from bookmarks.');
      } else {
        await addBookmark(
          user.$id,
          movieId,
          movie.title,
          `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        );
        setIsBookmarked(true);
        Alert.alert('Success', 'Movie bookmarked!');
      }
    } catch (error) {
      console.error('Bookmark Error:', error);
      Alert.alert('Error', 'Could not update bookmark.');
    }
  };

  return (
    <View className='bg-primary flex-1'>
      <ScrollView contentContainerStyle={{ paddingBottom: 160 }}>
        <Image
          source={{ uri: `https://image.tmdb.org/t/p/w500${movie?.poster_path}` }}
          className='w-full h-[550px]'
          resizeMode='stretch'
        />

        {/* Trailer Section */}
        {movie?.trailerKey && (
          <View className="mt-5 px-5">
            <Text className="text-white font-bold text-lg mb-3">Watch Trailer</Text>
            <YoutubePlayer height={220} play={false} videoId={movie.trailerKey} />
          </View>
        )}

        <View className='px-5 mt-5'>
          <Text className='text-white font-bold text-xl'>{movie?.title}</Text>
          <View className='flex-row item-center gap-x-1 mt-2'>
            <Text className='text-light-200 text-sm mb-2 mr-2'>
              {movie?.release_date?.split('-')[0]} •
            </Text>
            <Text className='text-light-200 text-sm mb-2 mr-2'>
              {movie?.adult ? 'R' : 'PG-13'} •
            </Text>
            <Text className='text-light-200 text-sm mb-2'>{movie?.runtime} mins</Text>
          </View>
          <View className='flex-row items-center bg-dark-100 px-2 py-1 rounded-md gap-x-1 mt-2'>
            <Image source={icons.star} className='size-4' />
            <Text className='text-white font-bold text-sm'>
              {Math.round(movie?.vote_average ?? 0)}/10
            </Text>
            <Text className='text-light-200 text-sm'>({movie?.vote_count} votes)</Text>
          </View>
          <MovieInfo label='Overview' value={movie?.overview} />
          <MovieInfo label='Genres' value={movie?.genres?.map((g) => g.name).join(' - ') || 'N/A'} />
          <View className='flex flex-row justify-between w-1/2'>
            <MovieInfo
              label='Budget'
              value={movie?.budget != null ? `$${movie.budget / 1_000_000} million` : 'N/A'}
            />
            <MovieInfo
              label='Revenue'
              value={`$${Math.round(movie?.revenue ?? 0) / 1_000_000} million`}
            />
          </View>
          <MovieInfo
            label='Production Company'
            value={movie?.production_companies.map((c) => c.name).join(' - ') || 'N/A'}
          />

          {/* Bookmark Button */}
          <TouchableOpacity
            className={`mt-4 px-4 py-2 rounded-lg flex-row items-center justify-center ${
              isBookmarked ? 'bg-gray-500' : 'bg-accent'
            }`}
            onPress={handleBookmark}
          >
            <Image source={icons.save} className="w-5 h-5 mr-2" tintColor="#fff" />
            <Text className="text-white font-semibold text-base">
              {isBookmarked ? 'Bookmarked' : 'Add to Bookmark'}
            </Text>
          </TouchableOpacity>

          {/* Rating & Reviews */}
          {user ? (
            <View className='mt-5'>
              <Text className='text-white font-bold text-lg mb-3'>Rate this Movie</Text>
              <MovieRating initialRating={0} initialText='' onSubmit={handlePostReview} />
            </View>
          ) : (
            <View className='mt-5'>
              <Text className='text-light-200 text-sm'>Please log in to rate this movie.</Text>
              <TouchableOpacity
                className='bg-accent rounded-lg py-2 items-center mt-2'
                onPress={() => router.push('/')}
              >
                <Text className='text-white font-semibold text-base'>Log In</Text>
              </TouchableOpacity>
            </View>
          )}

          <View className='mt-5'>
            <Text className='text-white font-bold text-lg mb-3'>User Reviews</Text>
            {reviewsLoading ? (
              <Text className='text-light-200 text-sm'>Loading reviews...</Text>
            ) : reviews.length > 0 ? (
              reviews.map((review) => <ReviewComponent key={review.$id} {...review} />)
            ) : (
              <Text className='text-light-200 text-sm'>No reviews yet.</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Go Back Button */}
      <TouchableOpacity
        className='absolute bottom-5 left-0 right-0 mx-5 bg-accent rounded-lg py-3.5 flex flex-row item-center justify-center z-50'
        onPress={() => router.back()}
      >
        <Image source={icons.arrow} className='size-5 mr-1 mt-0.5 rotate-180' tintColor={'#fff'} />
        <Text className='text-white font-semibold text-base'>Go back</Text>
      </TouchableOpacity>
    </View>
  );
};

export default MovieDetails;