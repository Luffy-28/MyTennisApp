import { icons } from '@/constants/icons';
import React, { useState } from 'react';
import { Image, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface Props {
  initialRating?: number;
  initialText?: string;
  onSubmit?: (rating: number, text: string) => void;
}

const MovieRating = ({ initialRating = 0, initialText = '', onSubmit }: Props) => {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);

  const handleRatingPress = (newRating: number) => {
    setRating(newRating);
  };

  const handleSubmit = () => {
    if (onSubmit && rating > 0 && text.trim()) {
      onSubmit(rating, text);
      setRating(0);
      setText('');
    }
  };

  return (
    <View className='bg-dark-200 rounded-fully px-5 py-4'>
      <View className='flex-row items-center mb-3'>
        <View className='flex-row mr-3'>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => handleRatingPress(star)}
              className='mr-1'
            >
              <Image
                source={icons.star}
                className='size-5'
                resizeMode='contain'
                tintColor={star <= rating ? '#FFD700' : '#a8b5db'}
              />
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          placeholder='Add your review'
          value={text}
          onChangeText={setText}
          placeholderTextColor='#a8b5db'
          className='flex-1 text-white'
          multiline
        />
      </View>
      <TouchableOpacity
        className='bg-accent rounded-lg py-2 items-center'
        onPress={handleSubmit}
        disabled={rating === 0 || !text.trim()}
      >
        <Text className='text-white font-semibold text-base'>Submit Review</Text>
      </TouchableOpacity>
    </View>
  );
};

export default MovieRating;