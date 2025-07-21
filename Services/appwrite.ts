// track searches by user
import search from '@/app/(tabs)/search';
import { Client, Databases, Query, ID, Account, Models, } from 'react-native-appwrite';

const DATABASE_ID = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID!;
const COLLECTION_ID = process.env.EXPO_PUBLIC_APPWRITE_COLLECTION_ID!;
const BookMark_Id = process.env.EXPO_PUBLIC_APPWRITE_BOOKMARK_COLLECTION_ID!;


const client = new Client()
    .setEndpoint('https://syd.cloud.appwrite.io/v1')
    .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!)

const database = new Databases(client);

const account = new Account(client);

export type User = Models.User<Models.Preferences>;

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
export const addBookmark = async (userId: string, movie: Movie) => {
  try {
    // OPTIONAL: check if bookmark already exists
    const existing = await database.listDocuments(DATABASE_ID, BookMark_Id, [
      Query.equal('userId', userId),
      Query.equal('movieId', movie.id),
    ]);

    if (existing.documents.length > 0) {
      console.log('✅ Already bookmarked!');
      return;
    }

    // ✅ create new bookmark
    await database.createDocument(DATABASE_ID, BookMark_Id, ID.unique(), {
      userId: userId,
      movieId: movie.id,
      title: movie.title,
      poster_url: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
    });

    console.log('✅ Bookmark added!');
  } catch (err) {
    console.error('❌ Error adding bookmark:', err);
  }
}
export const getBookmarks = async (userId: string): Promise<Bookmark[] | undefined> => {
  try {
    const result = await database.listDocuments(DATABASE_ID, BookMark_Id, [
      Query.equal('userId', userId),
      Query.orderDesc('$createdAt'), // newest first
    ]);
    return result.documents as unknown as Bookmark[];
  } catch (err) {
    console.error('❌ Error fetching bookmarks:', err);
  }
}
export const deleteBookmark = async (bookmarkId: string) => {
  try {
    await database.deleteDocument(DATABASE_ID, BookMark_Id, bookmarkId);
    console.log('✅ Bookmark removed');
  } catch (err) {
    console.error('Error deleting bookmark:', err);
  }
}
// Authentication functions
export const signup = async (email: string, password: string, name: string) => {
  try {
    // Create a new user
    await account.create(ID.unique(), email, password, name);

    // Immediately create a session for them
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
    // Check if there's an active session and log out if present
    const currentUser = await getCurrentUser();
    if (currentUser) {
      await logout(); // Log out the current session
      console.log('Cleared existing session');
    }

    // Create a new session with email & password
    await account.createEmailPasswordSession(email, password);

    // Fetch current logged-in user
    const user = await account.get();
    console.log('Login success:', user);
    return user;
  } catch (err: any) {
    console.error('Login error:', err.message || err);
    throw err;
  }
};


export const getCurrentUser = async () => {
  try {
    return await account.get();
  } catch {
    return null;
  }
};

export const logout = async () => {
  try {
    // Check if there's an active session
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      console.log('No active session to log out from');
      return; // Exit early if no session exists
    }

    // Delete the current session
    await account.deleteSession('current');
    console.log(' Logged out');
  } catch (err: any) {
    console.error('Logout error:', err.message || err);
    throw err; // Rethrow error to handle in UI
  }
};