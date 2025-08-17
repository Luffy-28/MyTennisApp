import { Client, Databases, Query, ID, Account, Models, Storage } from 'react-native-appwrite';
import * as FileSystem from 'expo-file-system';
import { TMDB_Config } from './api';
import { useEffect, useState } from 'react';

export const DATABASE_ID = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID!;
const COLLECTION_ID = process.env.EXPO_PUBLIC_APPWRITE_COLLECTION_ID!;
const BookMark_Id = process.env.EXPO_PUBLIC_APPWRITE_BOOKMARK_COLLECTION_ID!;
const REVIEW_COLLECTION_ID = process.env.EXPO_PUBLIC_APPWRITE_REVIEW_COLLECTION_ID!;

export const client = new Client()
  .setEndpoint('https://syd.cloud.appwrite.io/v1')
  .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!);

export const storage = new Storage(client);
const database = new Databases(client);
export const account = new Account(client);

export type User = Models.User<Models.Preferences>;

export interface Review {
  $id: string;
  movieId: number;
  movieTitle: string; // REQUIRED now
  username: string;
  userImage?: string;
  timestamp: string; // ISO string or $createdAt
  rating: number;
  text: string;
  userId: string;
}


// Update name
export const updateUserName = async (newName: string) => {
  try {
    return await account.updateName(newName);
  } catch (err) {
    console.error('Error updating name:', err);
    throw err;
  }
};

// Update email
export const updateUserEmail = async (newEmail: string, password: string) => {
  try {
    return await account.updateEmail(newEmail, password);
  } catch (err) {
    console.error('Error updating email:', err);
    throw err;
  }
};

// Update password
export const updateUserPassword = async (newPassword: string, oldPassword?: string) => {
  try {
    return await account.updatePassword(newPassword, oldPassword);
  } catch (err) {
    console.error('Error updating password:', err);
    throw err;
  }
};

// Update profile image (upload to storage + save URL in prefs)
export const updateUserProfileImage = async (localUri: string) => {
  try {
    // Get file info (size is required by Appwrite)
    const fileInfo = await FileSystem.getInfoAsync(localUri, { size: true });
    if (!fileInfo.exists || !fileInfo.size) {
      throw new Error('Unable to read file size');
    }

    // Build file object with size
    const fileObj = {
      uri: localUri,
      name: `profile-${Date.now()}.jpg`,
      type: 'image/jpeg',
      size: fileInfo.size,
    };

    // Upload file to Appwrite Storage
    const uploaded = await storage.createFile(
      process.env.EXPO_PUBLIC_APPWRITE_STORAGE_BUCKET_ID!,
      ID.unique(),
      fileObj
    );

    // Generate public file URL
    const fileUrl = `${client.config.endpoint}/storage/buckets/${
      process.env.EXPO_PUBLIC_APPWRITE_STORAGE_BUCKET_ID!
    }/files/${uploaded.$id}/view?project=${process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!}`;

    // Save photo URL in user prefs
    await account.updatePrefs({ photoURL: fileUrl });

    return fileUrl;
  } catch (err) {
    console.error('Error updating profile image:', err);
    throw err;
  }
};


// --------------------
// USER REVIEW FUNCTIONS
// --------------------

// Get all reviews by logged-in user
export const useRealtimeReviews = (userId: string, movieId: string = "") => {
  const [data, setData] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchReviews = async () => {
    if (!userId) {
      console.warn("⚠️ Skipping fetch: No userId provided");
      setData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const queries = [Query.equal("userId", userId)];

      if (movieId && typeof movieId === "string" && movieId.trim() !== "") {
        console.log(`Adding movieId filter to query: ${movieId}`);
        queries.push(Query.equal("movieId", movieId.trim()));
      } else {
        console.log("Fetching all reviews for user (no movieId filter)");
      }

      console.log("Fetching reviews with queries:", queries);
      const res = await database.listDocuments(
        DATABASE_ID,
        REVIEW_COLLECTION_ID,
        queries
      );

      console.log(" Fetched reviews from Appwrite:", res.documents);

      const reviewsWithTitles = res.documents.map((doc) => ({
        $id: doc.$id,
        movieId: doc.movieId,
        movieTitle: doc.movieTitle || "Unknown Movie",
        username: doc.username,
        userImage: doc.userImage,
        timestamp: doc.$createdAt,
        rating: doc.rating,
        text: doc.text,
      })) as Review[];

      setData(reviewsWithTitles);
      setError(null);
    } catch (err: any) {
      setError(err);
      console.error("Error fetching reviews:", err.message, err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!userId) {
      console.warn("Skipping subscription: No userId provided");
      setData([]);
      setLoading(false);
      return;
    }

    // Initial fetch
    fetchReviews();

    // Subscribe to real-time updates
    const unsubscribe = client.subscribe(
      `databases.${DATABASE_ID}.collections.${REVIEW_COLLECTION_ID}.documents`,
      (response: any) => {
        console.log("Real-time event received:", response);
        const payload = response.payload;
        // Only refetch if the event is relevant
        if (
          payload.userId === userId &&
          (!movieId || payload.movieId === movieId) &&
          (
            response.events.includes("databases.*.collections.*.documents.*.create") ||
            response.events.includes("databases.*.collections.*.documents.*.update") ||
            response.events.includes("databases.*.collections.*.documents.*.delete")
          )
        ) {
          console.log(`Refetching reviews for userId: ${userId}, movieId: ${movieId || "all"}`);
          fetchReviews();
        }
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [userId, movieId]);

  return { data, loading, error, refetch: fetchReviews };
};

// Add Review
export const addReview = async (
  movieId: string,
  movieTitle: string,
  rating: number,
  text: string,
  user: User
) => {
  try {
    const currentUser = await account.get();
    if (!currentUser) throw new Error("No active user session");

    const review = await database.createDocument(
      DATABASE_ID,
      REVIEW_COLLECTION_ID,
      ID.unique(),
      {
        userId: currentUser.$id,
        movieId,
        movieTitle, 
        username: user.name || user.email.split("@")[0],
        userImage: user.prefs?.photoURL || "",
        timestamp: new Date().toISOString(), 
        rating,
        text
      }
    );

    console.log("Review added:", review);
    return review as unknown as Review;
  } catch (err) {
    console.error("Error adding review:", err);
    throw err;
  }
};

// Update Review
export const updateReview = async (
  reviewId: string,
  updatedFields: Partial<Pick<Review, "rating" | "text" | "movieTitle">>
) => {
  try {
    return await database.updateDocument(
      DATABASE_ID,
      REVIEW_COLLECTION_ID,
      reviewId,
      {
        ...updatedFields,
        timestamp: new Date().toISOString() // Update timestamp on edit
      }
    );
  } catch (err) {
    console.error("Error updating review:", err);
    throw err;
  }
};

//  Delete Review
export const deleteReview = async (reviewId: string) => {
  try {
    await database.deleteDocument(DATABASE_ID, REVIEW_COLLECTION_ID, reviewId);
    console.log("Review deleted");
  } catch (err) {
    console.error("Error deleting review:", err);
    throw err;
  }
};
export const updateSearchCount = async (query: string, movie: Movie) => {

try {
    // check if the search query already exists in the database
    const result = await database.listDocuments(
        DATABASE_ID,
        COLLECTION_ID,[
            Query.equal('searchQuery', query)
        ])
        if (result.documents.length > 0) {
            // if a document is found increment the search count
            const existingMovie = result.documents[0];
            await database.updateDocument(
                DATABASE_ID,
                COLLECTION_ID,
                existingMovie.$id,
                {
                    count: existingMovie.count + 1,
                }

            )

        }else{
            await database.createDocument(
                DATABASE_ID,
                COLLECTION_ID,
                ID.unique(),{
                    searchQuery: query,
                    movie_id: movie.id,
                    count: 1,
                    title: movie.title,
                    poster_url: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                } )
        }
    } catch (error) {
        console.log(error)
    }
    // check seach if exists
//if a document is found increment the search count
//if no document is found c 
// create a new document with count 1

}

export const getTrendingMovies = async(): Promise<TrendingMovie[] | undefined> => {
    try {
        const result = await database.listDocuments(
        DATABASE_ID,
        COLLECTION_ID,[
            Query.limit(5),
            Query.orderDesc('count'),
        ])
        return result.documents as unknown as TrendingMovie[]
        
    } catch (error) {
        console.log(error)
    }  
}
export interface Bookmark extends Models.Document {
  userId: string;
  movieId: number;
  movieTittle: string;
  posterPath: string;
}

export const addBookmark = async (
  userId: string,
  movieId: number,
  movieTittle: string,
  posterPath: string, 
) => {
  try {
    const result = await database.createDocument<Bookmark>(
      DATABASE_ID,
       BookMark_Id,
      ID.unique(),
      { userId, movieId, movieTittle, posterPath }
    );
    return result;
  } catch (error) {
    console.error('Add bookmark error:', error);
    return null;
  }
};


export const getBookmarks = async (userId: string): Promise<Bookmark[]> => {
  try {
    const result = await database.listDocuments(DATABASE_ID, BookMark_Id, [
      Query.equal('userId', [userId]),
      Query.orderDesc('$createdAt'),
    ]);

    return result.documents.map((doc) => ({
      $id: doc.$id,
      userId: doc.userId,
      movieId: doc.movieId,
      movieTittle: doc.movieTittle,
      posterPath: doc.posterPath,
    })) as Bookmark[];
  } catch (err) {
    console.error('Error fetching bookmarks:', err);
    throw err;
  }
};


export const deleteBookmark = async (bookmarkId: string) => {
  try {
    await database.deleteDocument(DATABASE_ID,  BookMark_Id, bookmarkId);
  } catch (error) {
    console.error('Delete bookmark error:', error);
  }
};


export const getReviews = async (movieId: number): Promise<Review[] | undefined> => {
  try {
    const result = await database.listDocuments(DATABASE_ID, REVIEW_COLLECTION_ID, [
      Query.equal('movieId', movieId),
      Query.orderDesc('$createdAt'),
    ]);
    return result.documents.map((doc) => ({
      $id: doc.$id,
      movieId: doc.movieId,
      username: doc.username,
      userImage: doc.userImage,
      timestamp: doc.$createdAt,
      rating: doc.rating,
      text: doc.text,
    })) as Review[];
  } catch (err) {
    console.error('Error fetching reviews:', err);
  }
};

export const signup = async (email: string, password: string, name: string) => {
  try {
    await account.create(ID.unique(), email, password, name);
    await account.createEmailPasswordSession(email, password);
    const user = await account.get();
    console.log('Signup success:', user);
    return user;
  } catch (err: any) {
    console.error('Signup error:', err.message || err);
    throw err;
  }
};

export const login = async (email: string, password: string) => {
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) {
      await logout();
      console.log('Cleared existing session');
    }
    await account.createEmailPasswordSession(email, password);
    const user = await account.get();
    console.log('Login success:', user);
    return user;
  } catch (err: any) {
    console.error('Login error:', err.message || err);
    throw err;
  }
};

// Always get user with prefs.photoURL
export const getCurrentUser = async () => {
  try {
    const user = await account.get();
    return {
      ...user,
      profileImage: user.prefs?.photoURL || null, 
    };
  } catch {
    return null;
  }
};

export const logout = async () => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      console.log('No active session to log out from');
      return;
    }
    await account.deleteSession('current');
    console.log('Logged out');
  } catch (err: any) {
    console.error('Logout error:', err.message || err);
    throw err;
  }
};