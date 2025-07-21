export const TMDB_Config = {
    BASE_URl: 'https://api.themoviedb.org/3',
    API_KEY: process.env.EXPO_PUBLIC_MOVIE_API_KEY,
    HEADER:{
        accept: 'application/json',
        Authorization: `Bearer ${process.env.EXPO_PUBLIC_MOVIE_API_KEY}`
    }
}

export const fetchMovies = async ({ query }: {query: string}) => {
const endpoint = query
?`${TMDB_Config.BASE_URl}/search/movie?query=${encodeURIComponent(query)}`

: `${TMDB_Config.BASE_URl}/discover/movie?sort_by=popularity.desc`;

const response = await fetch(endpoint, {
    method: 'GET',
headers: TMDB_Config.HEADER,
});
if(!response.ok) {
   // @ts-ignore
    throw new Error('Failed to fetch movies', response.statusText);
}
const data = await response.json();
return data.results;
}

export const fetchMoviesDetials = async (movieId: string) : Promise<MovieDetails> => {
try {
    const response = await fetch(`${TMDB_Config.BASE_URl}/movie/${movieId}?api_key=${TMDB_Config.API_KEY}`,{
    method: 'GET',
    headers: TMDB_Config.HEADER,
    });

    if (!response.ok) 
        // @ts-ignore
        throw new Error('Failed to fetch movie details', response.statusText);
    const data = await response.json();
    return data;
} catch (error) {
    console.error('Error fetching movie details:', error);
    throw error;
}

}