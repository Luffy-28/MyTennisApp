// track searches by user
import search from '@/app/(tabs)/search';
import { Client, Databases, Query, ID } from 'react-native-appwrite'

const DATABASE_ID = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID!;
const COLLECTION_ID = process.env.EXPO_PUBLIC_APPWRITE_COLLECTION_ID!;


const client = new Client()
    .setEndpoint('https://syd.cloud.appwrite.io/v1')
    .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!)

const database = new Databases(client);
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