import { Stack } from "expo-router";
import './global.css';
import { StatusBar } from "react-native";
export default function RootLayout() {
  return <Stack>

    
    <StatusBar hidden={true}/>
    <Stack.Screen
    name="signup"
    options = {{ headerShown: false, }}
    />
    <Stack.Screen
    name="index"
    options = {{ headerShown: false, }}
    />
    <Stack.Screen
    name="(tabs)"
    options = {{ headerShown: false, }}
    />
    <Stack.Screen
    name="movies/[id]"
    options = {{ headerShown: false, }}
    />
  </Stack>
}
